"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Bold,
  Italic,
  Underline,
  Highlighter,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ImagePlus,
  Link2,
  Quote,
  Minus,
  Undo2,
  Redo2,
  Trash2,
  Maximize2,
  Minimize2,
  X,
  Upload,
  Check,
  Loader2,
  Type,
  ZoomIn,
  Move
} from "lucide-react";
import { Button } from "@/components/ui/button";

// ============================================================================
// SAFE HTML DETECTION, NORMALIZATION & SANITIZATION HELPERS
// ============================================================================

const HTML_TAG_REGEX = /<\/?(?:p|div|br|h[1-6]|ul|ol|li|strong|b|em|i|u|mark|blockquote|figure|figcaption|img|hr|span)\b/i;

export function isRichHtmlContent(raw = "") {
  return HTML_TAG_REGEX.test(String(raw || ""));
}

export function hasMeaningfulDiscussion(raw = "") {
  const str = String(raw || "").trim();
  if (!str) return false;
  if (/<img\b/i.test(str)) return true;
  const plainText = str
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .trim();
  return plainText.length > 0;
}

function escapeHtmlText(text = "") {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Convert legacy plain-text reading_content into clean HTML paragraphs,
 * or preserve existing rich HTML as-is.
 */
export function normalizeDiscussionHtml(raw = "") {
  const str = String(raw || "").trim();
  if (!str) return "";
  if (isRichHtmlContent(str)) return str;

  return str
    .split(/\n{2,}/)
    .map((para) => {
      const lines = para
        .split("\n")
        .map((l) => escapeHtmlText(l.trim()))
        .filter(Boolean);
      return lines.length > 0 ? `<p>${lines.join("<br />")}</p>` : "";
    })
    .filter(Boolean)
    .join("");
}

/**
 * Strict lightweight client-side sanitizer for rich discussion HTML.
 * Removes script/iframe/object tags, inline event handlers, and javascript: URLs.
 */
export function sanitizeDiscussionHtml(raw = "") {
  const normalized = normalizeDiscussionHtml(raw);
  if (!normalized) return "";

  if (typeof window === "undefined" || typeof DOMParser === "undefined") {
    return normalized
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
      .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
      .replace(/\son\w+="[^"]*"/gi, "")
      .replace(/\son\w+='[^']*'/gi, "");
  }

  const ALLOWED_TAGS = new Set([
    "P",
    "DIV",
    "BR",
    "H1",
    "H2",
    "H3",
    "STRONG",
    "B",
    "EM",
    "I",
    "U",
    "MARK",
    "UL",
    "OL",
    "LI",
    "BLOCKQUOTE",
    "HR",
    "FIGURE",
    "FIGCAPTION",
    "IMG",
    "SPAN"
  ]);

  const parser = new DOMParser();
  const doc = parser.parseFromString(normalized, "text/html");

  const walkAndClean = (node) => {
    const children = Array.from(node.childNodes);
    children.forEach((child) => {
      if (child.nodeType === 1) {
        const tag = child.tagName.toUpperCase();
        if (tag === "SCRIPT" || tag === "STYLE" || tag === "IFRAME" || tag === "OBJECT" || tag === "EMBED") {
          child.remove();
          return;
        }
        if (!ALLOWED_TAGS.has(tag)) {
          // Unwrap disallowed tags while preserving inner text/safe elements
          while (child.firstChild) {
            node.insertBefore(child.firstChild, child);
          }
          child.remove();
          return;
        }

        // Scrub attributes
        Array.from(child.attributes).forEach((attr) => {
          const name = attr.name.toLowerCase();
          const val = attr.value || "";
          if (name.startsWith("on")) {
            child.removeAttribute(attr.name);
            return;
          }

          if (tag === "IMG") {
            if (name === "src") {
              const cleanVal = val.trim();
              const safeSrc =
                /^https?:\/\//i.test(cleanVal) ||
                /^data:image\/[a-z0-9.+-]+;base64,/i.test(cleanVal) ||
                cleanVal.startsWith("/");
              if (!safeSrc) child.removeAttribute("src");
            } else if (name === "alt" || name === "data-width" || name === "data-align") {
              // Keep
            } else if (name === "style") {
              // Only preserve safe width/display/margin/border-radius rules
              const safeDecls = val
                .split(";")
                .map((d) => d.trim())
                .filter((d) =>
                  /^(?:width|max-width|display|margin|margin-left|margin-right|border-radius)\s*:/i.test(d)
                );
              if (safeDecls.length > 0) child.setAttribute("style", safeDecls.join("; "));
              else child.removeAttribute("style");
            } else {
              child.removeAttribute(attr.name);
            }
          } else if (tag === "FIGURE") {
            if (
              name === "data-width" ||
              name === "data-align" ||
              name === "data-wrap" ||
              name === "contenteditable"
            ) {
              if (name === "contenteditable") child.removeAttribute(attr.name);
            } else if (name === "style") {
              const safeDecls = val
                .split(";")
                .map((d) => d.trim())
                .filter((d) =>
                  /^(?:width|max-width|float|clear|margin|margin-top|margin-bottom|margin-left|margin-right|text-align)\s*:/i.test(
                    d
                  )
                );
              if (safeDecls.length > 0) child.setAttribute("style", safeDecls.join("; "));
              else child.removeAttribute("style");
            } else {
              child.removeAttribute(attr.name);
            }
          } else if (name === "style") {
            const safeDecls = val
              .split(";")
              .map((d) => d.trim())
              .filter((d) => /^(?:text-align|background-color|color)\s*:/i.test(d));
            if (safeDecls.length > 0) child.setAttribute("style", safeDecls.join("; "));
            else child.removeAttribute("style");
          } else {
            child.removeAttribute(attr.name);
          }
        });

        walkAndClean(child);
      }
    });
  };

  walkAndClean(doc.body);
  return doc.body.innerHTML;
}

/**
 * Resize & compress an uploaded/pasted image file cleanly in the browser
 * so lessons save quickly into Supabase without hitting huge payload limits.
 */
async function compressImageFileToDataUrl(file, maxWidth = 960, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const dataUrl = reader.result;
      // Preserve animated GIFs directly if small (< 1.2MB)
      if (file.type === "image/gif" && file.size < 1.2 * 1024 * 1024) {
        resolve(dataUrl);
        return;
      }

      const img = new window.Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        try {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxWidth) {
            h = Math.round((h * maxWidth) / w);
            w = maxWidth;
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(dataUrl);
            return;
          }
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const outMime = file.type === "image/png" ? "image/png" : "image/jpeg";
          const compressed = canvas.toDataURL(outMime, quality);
          // Convert large PNG screenshots to lightweight JPEG so multi-image lessons save reliably
          if (outMime === "image/png" && compressed.length > 180000) {
            resolve(canvas.toDataURL("image/jpeg", 0.82));
          } else {
            resolve(compressed);
          }
        } catch {
          resolve(dataUrl);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function buildFigureStyle(widthPct = "85%", align = "center", wrap = "break") {
  if (wrap === "wrap-left") {
    return `width: ${widthPct}; max-width: 100%; float: left; margin: 4px 18px 12px 0; text-align: center;`;
  }
  if (wrap === "wrap-right") {
    return `width: ${widthPct}; max-width: 100%; float: right; margin: 4px 0 12px 18px; text-align: center;`;
  }
  const marginStyle =
    align === "left"
      ? "margin: 12px auto 12px 0;"
      : align === "right"
      ? "margin: 12px 0 12px auto;"
      : "margin: 12px auto;";
  return `width: ${widthPct}; max-width: 100%; float: none; clear: both; ${marginStyle} text-align: ${align};`;
}

function getCaretPointFromXY(x, y) {
  if (typeof document === "undefined") return null;
  if (typeof document.caretRangeFromPoint === "function") {
    const r = document.caretRangeFromPoint(x, y);
    if (r) return { node: r.startContainer, offset: r.startOffset, range: r };
  }
  if (typeof document.caretPositionFromPoint === "function") {
    const pos = document.caretPositionFromPoint(x, y);
    if (pos) {
      const r = document.createRange();
      try {
        r.setStart(pos.offsetNode, pos.offset);
        r.collapse(true);
      } catch {
        return null;
      }
      return { node: pos.offsetNode, offset: pos.offset, range: r };
    }
  }
  return null;
}

function findDirectEditorChild(editorEl, node) {
  let curr = node;
  while (curr && curr.parentNode && curr.parentNode !== editorEl) {
    curr = curr.parentNode;
  }
  return curr && curr.parentNode === editorEl ? curr : null;
}

function rejoinSplitParagraphAround(fig) {
  if (!fig || !fig.parentNode) return;
  const prev = fig.previousElementSibling;
  const next = fig.nextElementSibling;
  if (
    prev &&
    next &&
    prev.tagName === "P" &&
    next.tagName === "P" &&
    next.getAttribute("data-split-para") === "1"
  ) {
    const prevTxt = prev.textContent || "";
    const nextTxt = next.textContent || "";
    if (prevTxt && nextTxt && !/\s$/.test(prevTxt) && !/^\s/.test(nextTxt)) {
      prev.appendChild(document.createTextNode(" "));
    }
    while (next.firstChild) {
      prev.appendChild(next.firstChild);
    }
    next.remove();
  }
}

function normalizeTopLevelTextNodes(editorEl) {
  const nodes = Array.from(editorEl.childNodes);
  for (const n of nodes) {
    if (n.nodeType === 3 && n.textContent && n.textContent.trim().length > 0) {
      const p = document.createElement("p");
      editorEl.insertBefore(p, n);
      p.appendChild(n);
    }
  }
}

function insertFigureAtDropPoint(editorEl, fig, clientX, clientY) {
  normalizeTopLevelTextNodes(editorEl);

  // Temporarily hide fig from hit testing so caretRangeFromPoint sees the text underneath
  const prevVis = fig.style.display;
  fig.style.display = "none";
  const caret = getCaretPointFromXY(clientX, clientY);
  fig.style.display = prevVis;

  if (caret && editorEl.contains(caret.node) && caret.node !== editorEl) {
    const topBlock = findDirectEditorChild(editorEl, caret.node);
    if (topBlock && topBlock !== fig) {
      // If dropped inside a paragraph/div with text, split cleanly at the exact word boundary of that line!
      if (
        (topBlock.tagName === "P" || topBlock.tagName === "DIV") &&
        caret.node.nodeType === 3 &&
        (topBlock.textContent || "").trim().length > 0
      ) {
        const text = caret.node.textContent || "";
        let splitOffset = Math.max(0, Math.min(text.length, caret.offset));
        // Snap splitOffset to the start of the current word so words are never broken in half
        while (splitOffset > 0 && !/\s/.test(text[splitOffset - 1])) {
          splitOffset -= 1;
        }

        try {
          const beforeRange = document.createRange();
          beforeRange.setStart(topBlock, 0);
          beforeRange.setEnd(caret.node, splitOffset);

          const afterRange = document.createRange();
          afterRange.setStart(caret.node, splitOffset);
          afterRange.setEnd(topBlock, topBlock.childNodes.length);

          const beforeText = beforeRange.toString().trim();
          const afterText = afterRange.toString().trim();

          if (!beforeText) {
            editorEl.insertBefore(fig, topBlock);
            return;
          }
          if (!afterText) {
            editorEl.insertBefore(fig, topBlock.nextSibling);
            return;
          }

          // Split into two clean paragraphs so text above stays full-width and text below wraps beside the image
          const afterFrag = afterRange.extractContents();
          const secondP = document.createElement("p");
          secondP.setAttribute("data-split-para", "1");
          secondP.appendChild(afterFrag);

          // Trim leading space on second paragraph
          if (secondP.firstChild && secondP.firstChild.nodeType === 3) {
            secondP.firstChild.textContent = secondP.firstChild.textContent.replace(/^\s+/, "");
          }

          editorEl.insertBefore(fig, topBlock.nextSibling);
          editorEl.insertBefore(secondP, fig.nextSibling);
          return;
        } catch {
          // Fall back to block placement below
        }
      }

      // Non-splittable block (heading, list, quote, empty line): place before or after based on vertical midpoint
      const rect = topBlock.getBoundingClientRect();
      if (clientY < rect.top + rect.height / 2) {
        editorEl.insertBefore(fig, topBlock);
      } else {
        editorEl.insertBefore(fig, topBlock.nextSibling);
      }
      return;
    }
  }

  // Fallback: match against vertical rects of all direct child elements
  const siblings = Array.from(editorEl.children).filter((node) => node !== fig);
  for (const sib of siblings) {
    const rect = sib.getBoundingClientRect();
    if (clientY < rect.top + rect.height / 2) {
      editorEl.insertBefore(fig, sib);
      return;
    }
  }
  editorEl.appendChild(fig);
}

// ============================================================================
// SHARED STYLES FOR BOTH DOCS EDITOR & STUDENT RENDERER
// ============================================================================
const DOC_PROSE_CLASSES = [
  "topic-doc-prose flow-root break-words text-slate-700 leading-relaxed",
  "[&_p]:my-2 [&_p]:leading-relaxed",
  "[&_h1]:text-xl [&_h1]:font-bold [&_h1]:font-serif [&_h1]:text-[#002D62] [&_h1]:mt-4 [&_h1]:mb-2",
  "[&_h2]:text-lg [&_h2]:font-bold [&_h2]:font-serif [&_h2]:text-[#002D62] [&_h2]:mt-3.5 [&_h2]:mb-1.5",
  "[&_h3]:text-base [&_h3]:font-bold [&_h3]:text-[#002D62] [&_h3]:mt-3 [&_h3]:mb-1",
  "[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2 [&_ul]:space-y-1 [&_ul]:overflow-hidden",
  "[&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2 [&_ol]:space-y-1 [&_ol]:overflow-hidden",
  "[&_blockquote]:border-l-4 [&_blockquote]:border-[#C5A059] [&_blockquote]:bg-amber-50/50 [&_blockquote]:pl-3.5 [&_blockquote]:pr-3 [&_blockquote]:py-2 [&_blockquote]:my-3 [&_blockquote]:italic [&_blockquote]:text-slate-700 [&_blockquote]:rounded-r-lg [&_blockquote]:overflow-hidden",
  "[&_mark]:bg-amber-200/80 [&_mark]:px-1 [&_mark]:rounded",
  "[&_hr]:my-4 [&_hr]:border-slate-200 [&_hr]:clear-both",
  "[&_figure]:rounded-xl [&_figure]:transition-all",
  "max-sm:[&_figure[data-wrap^='wrap-']]:!float-none max-sm:[&_figure[data-wrap^='wrap-']]:!w-full max-sm:[&_figure[data-wrap^='wrap-']]:!mx-0",
  "[&_figure_img]:w-full [&_figure_img]:h-auto [&_figure_img]:rounded-xl [&_figure_img]:border [&_figure_img]:border-slate-200 [&_figure_img]:shadow-xs [&_figure_img]:block",
  "[&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-xl [&_img]:border [&_img]:border-slate-200 [&_img]:shadow-xs",
  "[&_figcaption]:text-[11.5px] [&_figcaption]:text-slate-500 [&_figcaption]:italic [&_figcaption]:mt-1.5 [&_figcaption]:text-center"
].join(" ");

// ============================================================================
// 1. GOOGLE DOCS / MS WORD STYLE EDITOR COMPONENT (FOR FACULTY)
// ============================================================================
export function TopicDiscussionEditor({
  value = "",
  onChange,
  onRegisterGetter = null,
  placeholder = "Write or paste your lesson discussion here. You can upload, drag-and-drop, or paste (Ctrl+V) images directly into the page...",
  minHeight = "250px",
  maxHeight = "340px"
}) {
  const editorRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const fileInputRef = useRef(null);
  const savedRangeRef = useRef(null);
  const lastEmittedHtmlRef = useRef(null);

  const [isExpanded, setIsExpanded] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [dragGhost, setDragGhost] = useState(null); // { x, y, src, wrapLabel, width, dropLine: { left, top, width } | null }
  const [showUrlPopover, setShowUrlPopover] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [imageCaptionInput, setImageCaptionInput] = useState("");
  const [editorNotice, setEditorNotice] = useState(null);

  // Selected inline figure for Docs/Word-style resize / align / caption / delete controls
  const [selectedFigure, setSelectedFigure] = useState(null); // { el, width, align, caption }

  // Sync external value into contentEditable only when opening/switching lessons (never clobbering cursor)
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (lastEmittedHtmlRef.current === value) return;
    const normalized = normalizeDiscussionHtml(value);
    if (el.innerHTML !== normalized) {
      el.innerHTML = normalized;
    }
    lastEmittedHtmlRef.current = value;
  }, [value]);

  // Register synchronous getter with parent so Save always reads the exact latest sanitized HTML
  useEffect(() => {
    if (typeof onRegisterGetter !== "function") return undefined;
    onRegisterGetter(() => {
      const el = editorRef.current;
      if (!el) return sanitizeDiscussionHtml(value);
      return sanitizeDiscussionHtml(el.innerHTML);
    });
    return () => {
      onRegisterGetter(null);
    };
  }, [onRegisterGetter, value]);

  const emitChange = useCallback(
    (shouldSanitize = false) => {
      const el = editorRef.current;
      if (!el || typeof onChange !== "function") return;
      const nextHtml = shouldSanitize ? sanitizeDiscussionHtml(el.innerHTML) : el.innerHTML;
      lastEmittedHtmlRef.current = nextHtml;
      onChange(nextHtml);
    },
    [onChange]
  );

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (sel && savedRangeRef.current && el.contains(savedRangeRef.current.startContainer)) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const applyFormatCommand = (cmd, arg = null) => {
    restoreSelection();
    try {
      document.execCommand(cmd, false, arg);
    } catch {
      // Ignore unsupported execCommand fallbacks
    }
    emitChange();
  };

  const insertImageElement = useCallback(
    (src, caption = "") => {
      const el = editorRef.current;
      if (!el || !src) return;

      restoreSelection();

      const figure = document.createElement("figure");
      figure.setAttribute("data-width", "85%");
      figure.setAttribute("data-align", "center");
      figure.setAttribute("data-wrap", "break");
      figure.setAttribute("style", buildFigureStyle("85%", "center", "break"));

      const img = document.createElement("img");
      img.src = src;
      img.alt = caption || "Lesson illustration";
      figure.appendChild(img);

      if (caption && caption.trim()) {
        const cap = document.createElement("figcaption");
        cap.textContent = caption.trim();
        figure.appendChild(cap);
      }

      const spacer = document.createElement("p");
      spacer.innerHTML = "<br />";

      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && el.contains(sel.anchorNode)) {
        const range = sel.getRangeAt(0);
        range.deleteContents();
        range.insertNode(spacer);
        range.insertNode(figure);
        // Move caret into the paragraph after the image
        const nextRange = document.createRange();
        nextRange.setStart(spacer, 0);
        nextRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nextRange);
      } else {
        el.appendChild(figure);
        el.appendChild(spacer);
      }

      setSelectedFigure({
        el: figure,
        width: "85%",
        align: "center",
        wrap: "break",
        caption: caption.trim()
      });
      emitChange(true);
    },
    [emitChange]
  );

  const handleImageFiles = useCallback(
    async (files) => {
      const imageFiles = Array.from(files || []).filter((f) => f.type?.startsWith("image/"));
      if (imageFiles.length === 0) return;

      setIsProcessingImage(true);
      setEditorNotice(null);
      try {
        for (const file of imageFiles) {
          if (file.size > 10 * 1024 * 1024) {
            setEditorNotice("Please choose images smaller than 10 MB.");
            continue;
          }
          const dataUrl = await compressImageFileToDataUrl(file);
          const defaultCaption = file.name
            .replace(/\.[^.]+$/, "")
            .replace(/[_-]+/g, " ")
            .trim();
          insertImageElement(dataUrl, defaultCaption);
        }
      } catch {
        setEditorNotice("Could not process one of the selected images.");
      } finally {
        setIsProcessingImage(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    },
    [insertImageElement]
  );

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const pastedImages = [];
    for (const item of items) {
      if (item.type && item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) pastedImages.push(file);
      }
    }
    if (pastedImages.length > 0) {
      e.preventDefault();
      handleImageFiles(pastedImages);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDraggingFile(false);
    if (e.dataTransfer?.files?.length) {
      handleImageFiles(e.dataTransfer.files);
    }
  };

  // Free MS Word / Google Docs-style 2D pointer dragging for images
  // Lets you freely drag an image over ANY line/paragraph (top, middle, or bottom) and left/center/right!
  const handleEditorMouseDown = (e) => {
    if (e.button !== 0) return;
    const targetImg = e.target.closest("img");
    const editorEl = editorRef.current;
    if (!targetImg || !editorEl || !editorEl.contains(targetImg)) return;

    e.preventDefault();

    let fig = targetImg.closest("figure");
    if (!fig) {
      fig = document.createElement("figure");
      fig.setAttribute("data-width", "45%");
      fig.setAttribute("data-align", "left");
      fig.setAttribute("data-wrap", "wrap-left");
      fig.setAttribute("style", buildFigureStyle("45%", "left", "wrap-left"));
      targetImg.parentNode?.insertBefore(fig, targetImg);
      fig.appendChild(targetImg);
    }

    const startX = e.clientX;
    const startY = e.clientY;
    const imgSrc = targetImg.src || "";
    const initialWrap = fig.getAttribute("data-wrap") || "break";
    const initialWidth = fig.getAttribute("data-width") || "85%";
    const initialAlign = fig.getAttribute("data-align") || "center";
    const capEl = fig.querySelector("figcaption");
    const initialCaption = capEl ? capEl.textContent || "" : "";

    let currentWrap = initialWrap;
    let currentWidth = initialWidth;
    let currentAlign = initialAlign;
    let lastClientX = startX;
    let lastClientY = startY;
    let hasDragged = false;

    const getWrapLabel = (w) =>
      w === "wrap-left" ? "Wrap Left" : w === "wrap-right" ? "Wrap Right" : "Break Text";

    const handleMouseMove = (moveEv) => {
      const dx = moveEv.clientX - startX;
      const dy = moveEv.clientY - startY;
      if (!hasDragged && Math.hypot(dx, dy) < 6) return;

      if (!hasDragged) {
        hasDragged = true;
        fig.style.opacity = "0.25";
        fig.style.pointerEvents = "none";
      }

      lastClientX = moveEv.clientX;
      lastClientY = moveEv.clientY;

      // Auto-scroll editor container when dragging near top or bottom edge
      const scroller = scrollContainerRef.current;
      if (scroller) {
        const sRect = scroller.getBoundingClientRect();
        if (moveEv.clientY < sRect.top + 48) {
          scroller.scrollTop = Math.max(0, scroller.scrollTop - 16);
        } else if (moveEv.clientY > sRect.bottom - 48) {
          scroller.scrollTop += 16;
        }
      }

      // 1. Live Horizontal Wrap Mode (Free Left <-> Center <-> Right)
      const edRect = editorEl.getBoundingClientRect();
      const relX = (moveEv.clientX - edRect.left) / Math.max(1, edRect.width);

      if (initialWrap === "wrap-left" || initialWrap === "wrap-right") {
        if (relX < 0.5) {
          currentWrap = "wrap-left";
          currentAlign = "left";
        } else {
          currentWrap = "wrap-right";
          currentAlign = "right";
        }
      } else {
        if (relX < 0.36) {
          currentWrap = "wrap-left";
          currentAlign = "left";
          if (currentWidth === "85%" || currentWidth === "100%") currentWidth = "45%";
        } else if (relX > 0.64) {
          currentWrap = "wrap-right";
          currentAlign = "right";
          if (currentWidth === "85%" || currentWidth === "100%") currentWidth = "45%";
        } else {
          currentWrap = "break";
          currentAlign = "center";
        }
      }

      // 2. Compute Live Drop Line Indicator at exact text line under pointer
      let dropTop = moveEv.clientY;
      const caret = getCaretPointFromXY(moveEv.clientX, moveEv.clientY);
      if (caret && editorEl.contains(caret.node) && caret.range) {
        const cRect = caret.range.getBoundingClientRect();
        if (cRect && (cRect.top > 0 || cRect.height > 0)) {
          dropTop = cRect.top;
        }
      }

      const lineWidth =
        currentWrap === "break" ? Math.min(edRect.width, 460) : Math.max(140, edRect.width * 0.46);
      const lineLeft =
        currentWrap === "wrap-right"
          ? edRect.right - lineWidth
          : currentWrap === "break"
          ? edRect.left + (edRect.width - lineWidth) / 2
          : edRect.left;

      setDragGhost({
        x: moveEv.clientX,
        y: moveEv.clientY,
        src: imgSrc,
        wrapLabel: getWrapLabel(currentWrap),
        width: currentWidth,
        dropLine: {
          left: Math.max(edRect.left, lineLeft),
          top: Math.max(edRect.top, Math.min(edRect.bottom, dropTop)),
          width: Math.min(lineWidth, edRect.width)
        }
      });
    };

    const handleMouseUp = () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      setDragGhost(null);

      fig.style.opacity = "";
      fig.style.pointerEvents = "";

      if (hasDragged) {
        // 1. Rejoin any paragraph previously split around this figure
        rejoinSplitParagraphAround(fig);

        // 2. Drop the figure cleanly at the exact line / paragraph under the cursor
        insertFigureAtDropPoint(editorEl, fig, lastClientX, lastClientY);

        // 3. Apply final wrap/alignment/width style
        fig.setAttribute("data-width", currentWidth);
        fig.setAttribute("data-align", currentAlign);
        fig.setAttribute("data-wrap", currentWrap);
        fig.setAttribute("style", buildFigureStyle(currentWidth, currentAlign, currentWrap));

        // 4. Guarantee an editable paragraph exists at the very end if image was dropped at bottom
        if (!fig.nextElementSibling) {
          const tail = document.createElement("p");
          tail.innerHTML = "<br />";
          editorEl.appendChild(tail);
        }

        emitChange(true);
      }

      setSelectedFigure({
        el: fig,
        width: currentWidth,
        align: currentAlign,
        wrap: currentWrap,
        caption: initialCaption
      });
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  // Detect clicks on images/figures inside the document to display the Docs/Word image toolbar
  const handleEditorClick = (e) => {
    saveSelection();
    const targetImg = e.target.closest("img");
    if (targetImg && editorRef.current?.contains(targetImg)) {
      let fig = targetImg.closest("figure");
      // Wrap standalone pasted <img> into a <figure> so resize/align/caption work seamlessly
      if (!fig) {
        fig = document.createElement("figure");
        fig.setAttribute("data-width", "85%");
        fig.setAttribute("data-align", "center");
        fig.setAttribute("data-wrap", "break");
        fig.setAttribute("style", buildFigureStyle("85%", "center", "break"));
        targetImg.parentNode?.insertBefore(fig, targetImg);
        fig.appendChild(targetImg);
        emitChange(true);
      }
      const capEl = fig.querySelector("figcaption");
      setSelectedFigure({
        el: fig,
        width: fig.getAttribute("data-width") || "85%",
        align: fig.getAttribute("data-align") || "center",
        wrap: fig.getAttribute("data-wrap") || "break",
        caption: capEl ? capEl.textContent || "" : ""
      });
    } else if (!e.target.closest("figcaption")) {
      setSelectedFigure(null);
    }
  };

  const updateSelectedFigure = (updates) => {
    if (!selectedFigure?.el || !editorRef.current?.contains(selectedFigure.el)) {
      setSelectedFigure(null);
      return;
    }
    const fig = selectedFigure.el;
    let nextWrap = updates.wrap ?? selectedFigure.wrap ?? "break";
    let nextWidth = updates.width ?? selectedFigure.width ?? "85%";
    let nextAlign = updates.align ?? selectedFigure.align ?? "center";
    const nextCaption = updates.caption !== undefined ? updates.caption : selectedFigure.caption;

    // Auto-size down from wide/full to 45% when enabling text wrap so text immediately wraps beside the image
    if (
      updates.wrap &&
      (updates.wrap === "wrap-left" || updates.wrap === "wrap-right") &&
      (nextWidth === "85%" || nextWidth === "100%")
    ) {
      nextWidth = "45%";
    }
    if (updates.wrap === "wrap-left") nextAlign = "left";
    if (updates.wrap === "wrap-right") nextAlign = "right";
    if (updates.align === "center" && nextWrap !== "break") {
      nextWrap = "break";
    }

    fig.setAttribute("data-width", nextWidth);
    fig.setAttribute("data-align", nextAlign);
    fig.setAttribute("data-wrap", nextWrap);
    fig.setAttribute("style", buildFigureStyle(nextWidth, nextAlign, nextWrap));

    const imgEl = fig.querySelector("img");
    if (imgEl && nextCaption !== undefined) {
      imgEl.alt = nextCaption || "Lesson illustration";
    }

    let capEl = fig.querySelector("figcaption");
    if (nextCaption && nextCaption.trim()) {
      if (!capEl) {
        capEl = document.createElement("figcaption");
        fig.appendChild(capEl);
      }
      capEl.textContent = nextCaption;
    } else if (capEl) {
      capEl.remove();
    }

    setSelectedFigure({
      el: fig,
      width: nextWidth,
      align: nextAlign,
      wrap: nextWrap,
      caption: nextCaption
    });
    emitChange(true);
  };

  const removeSelectedFigure = () => {
    if (selectedFigure?.el && editorRef.current?.contains(selectedFigure.el)) {
      selectedFigure.el.remove();
      setSelectedFigure(null);
      emitChange();
    }
  };

  const handleInsertUrlSubmit = (e) => {
    e.preventDefault();
    const cleanUrl = imageUrlInput.trim();
    if (!cleanUrl || (!/^https?:\/\//i.test(cleanUrl) && !cleanUrl.startsWith("/"))) {
      setEditorNotice("Please enter a valid image URL starting with https:// or /");
      return;
    }
    insertImageElement(cleanUrl, imageCaptionInput.trim());
    setImageUrlInput("");
    setImageCaptionInput("");
    setShowUrlPopover(false);
    setEditorNotice(null);
  };

  const toolbarBtnCls =
    "h-7 w-7 rounded-lg text-slate-600 hover:text-[#002D62] hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0";

  return (
    <div
      className={
        isExpanded
          ? "fixed inset-4 sm:inset-8 z-[60] bg-white rounded-2xl border border-slate-300 shadow-2xl flex flex-col overflow-hidden"
          : "rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col shadow-2xs focus-within:ring-2 focus-within:ring-[#002D62]/20 focus-within:border-[#002D62]"
      }
    >
      {/* Hidden native image picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => handleImageFiles(e.target.files)}
        className="hidden"
      />

      {/* 1. Google Docs / MS Word Formatting & Image Toolbar */}
      <div className="px-2.5 py-2 bg-[#F8FAFC] border-b border-slate-200 flex flex-wrap items-center gap-1 select-none shrink-0">
        {/* Undo / Redo */}
        <button type="button" onClick={() => applyFormatCommand("undo")} title="Undo (Ctrl+Z)" className={toolbarBtnCls}>
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => applyFormatCommand("redo")} title="Redo (Ctrl+Y)" className={toolbarBtnCls}>
          <Redo2 className="h-3.5 w-3.5" />
        </button>

        <div className="h-4 w-px bg-slate-200 mx-0.5" />

        {/* Heading / Paragraph Style Selector */}
        <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-1.5 h-7">
          <Type className="h-3 w-3 text-slate-400 shrink-0" />
          <select
            defaultValue="P"
            onChange={(e) => {
              applyFormatCommand("formatBlock", e.target.value);
              e.target.value = "P";
            }}
            title="Text Style"
            className="text-[11px] font-semibold text-[#002D62] bg-transparent outline-none cursor-pointer pr-1"
          >
            <option value="P">Normal text</option>
            <option value="H1">Heading 1</option>
            <option value="H2">Heading 2</option>
            <option value="H3">Heading 3</option>
            <option value="BLOCKQUOTE">Quote</option>
          </select>
        </div>

        <div className="h-4 w-px bg-slate-200 mx-0.5" />

        {/* Text Emphasis */}
        <button type="button" onClick={() => applyFormatCommand("bold")} title="Bold (Ctrl+B)" className={toolbarBtnCls}>
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => applyFormatCommand("italic")} title="Italic (Ctrl+I)" className={toolbarBtnCls}>
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => applyFormatCommand("underline")} title="Underline (Ctrl+U)" className={toolbarBtnCls}>
          <Underline className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => applyFormatCommand("hiliteColor", "#FEF08A")}
          title="Highlight Text"
          className={toolbarBtnCls}
        >
          <Highlighter className="h-3.5 w-3.5" />
        </button>

        <div className="h-4 w-px bg-slate-200 mx-0.5" />

        {/* Lists & Quote & Divider */}
        <button type="button" onClick={() => applyFormatCommand("insertUnorderedList")} title="Bullet List" className={toolbarBtnCls}>
          <List className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => applyFormatCommand("insertOrderedList")} title="Numbered List" className={toolbarBtnCls}>
          <ListOrdered className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => applyFormatCommand("formatBlock", "BLOCKQUOTE")} title="Callout Quote" className={toolbarBtnCls}>
          <Quote className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => applyFormatCommand("insertHorizontalRule")} title="Horizontal Line" className={toolbarBtnCls}>
          <Minus className="h-3.5 w-3.5" />
        </button>

        <div className="h-4 w-px bg-slate-200 mx-0.5" />

        {/* Alignment */}
        <button type="button" onClick={() => applyFormatCommand("justifyLeft")} title="Align Left" className={toolbarBtnCls}>
          <AlignLeft className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => applyFormatCommand("justifyCenter")} title="Align Center" className={toolbarBtnCls}>
          <AlignCenter className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => applyFormatCommand("justifyRight")} title="Align Right" className={toolbarBtnCls}>
          <AlignRight className="h-3.5 w-3.5" />
        </button>

        <div className="h-4 w-px bg-slate-200 mx-0.5" />

        {/* Insert Image Buttons (Upload + URL) */}
        <button
          type="button"
          disabled={isProcessingImage}
          onClick={() => {
            saveSelection();
            fileInputRef.current?.click();
          }}
          title="Upload image from computer (or paste / drag-and-drop)"
          className="h-7 px-2.5 rounded-lg bg-[#002D62] hover:bg-[#001F44] text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 disabled:opacity-50"
        >
          {isProcessingImage ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ImagePlus className="h-3.5 w-3.5 text-[#DFCA95]" />
          )}
          <span>Insert Image</span>
        </button>

        <button
          type="button"
          onClick={() => {
            saveSelection();
            setShowUrlPopover((prev) => !prev);
          }}
          title="Insert image from URL"
          className={`h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border cursor-pointer transition-colors shrink-0 ${
            showUrlPopover
              ? "bg-blue-50 border-[#002D62] text-[#002D62]"
              : "bg-white border-slate-200 text-slate-600 hover:text-[#002D62]"
          }`}
        >
          <Link2 className="h-3 w-3" />
          <span className="hidden sm:inline">URL</span>
        </button>

        {/* Expand Full-Screen Document Mode */}
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          title={isExpanded ? "Exit Full-Screen Editor" : "Expand Document Editor"}
          className={`${toolbarBtnCls} ml-auto`}
        >
          {isExpanded ? <Minimize2 className="h-3.5 w-3.5 text-[#002D62]" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Optional Insert Image by URL Bar */}
      {showUrlPopover && (
        <form
          onSubmit={handleInsertUrlSubmit}
          className="px-3 py-2.5 bg-blue-50/70 border-b border-blue-200/70 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0"
        >
          <input
            type="url"
            value={imageUrlInput}
            onChange={(e) => setImageUrlInput(e.target.value)}
            placeholder="Paste image URL (https://...)"
            className="flex-1 text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-[#002D62]"
          />
          <input
            type="text"
            value={imageCaptionInput}
            onChange={(e) => setImageCaptionInput(e.target.value)}
            placeholder="Optional caption (e.g. Figure 1: Network Diagram)"
            className="sm:w-56 text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-[#002D62]"
          />
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="submit"
              size="sm"
              className="h-7 px-3 rounded-lg text-[11px] bg-[#002D62] hover:bg-[#001F44] text-white font-bold cursor-pointer"
            >
              <Check className="h-3 w-3 mr-1" /> Insert
            </Button>
            <button
              type="button"
              onClick={() => setShowUrlPopover(false)}
              className="p-1 rounded-lg text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      )}

      {/* Selected Image Docs/Word Style Control Bar (Wrap, Size, Alignment, Caption, Remove) */}
      {selectedFigure && (
        <div className="px-3 py-2 bg-[#002D62] text-white border-b border-[#001F44] flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#DFCA95] font-bold">
              Image:
            </span>

            {/* Docs / Word Text Wrapping Modes */}
            <div className="inline-flex items-center bg-white/10 rounded-lg p-0.5 gap-0.5" title="Text Wrapping">
              {[
                { id: "wrap-left", label: "Wrap Left", tip: "Float image left — text wraps around right side" },
                { id: "break", label: "Break Text", tip: "Place image on its own line (text above & below)" },
                { id: "wrap-right", label: "Wrap Right", tip: "Float image right — text wraps around left side" }
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  title={mode.tip}
                  onClick={() => updateSelectedFigure({ wrap: mode.id })}
                  className={`px-2 py-0.5 rounded text-[10.5px] font-semibold transition-colors cursor-pointer ${
                    (selectedFigure.wrap || "break") === mode.id
                      ? "bg-[#C5A059] text-[#001F44] font-bold"
                      : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            {/* Size Presets + Live Width Slider */}
            <div className="inline-flex items-center bg-white/10 rounded-lg px-1.5 py-0.5 gap-1.5" title="Image Width">
              {[
                { label: "25%", val: "25%" },
                { label: "45%", val: "45%" },
                { label: "65%", val: "65%" },
                { label: "Full", val: "100%" }
              ].map((sz) => (
                <button
                  key={sz.val}
                  type="button"
                  onClick={() => updateSelectedFigure({ width: sz.val })}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold transition-colors cursor-pointer ${
                    selectedFigure.width === sz.val
                      ? "bg-[#C5A059] text-[#001F44] font-bold"
                      : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  {sz.label}
                </button>
              ))}
              <input
                type="range"
                min={15}
                max={100}
                step={5}
                value={parseInt(selectedFigure.width || "45", 10) || 45}
                onChange={(e) => updateSelectedFigure({ width: `${e.target.value}%` })}
                title="Drag slider for custom image width"
                className="w-16 h-1.5 accent-[#C5A059] cursor-pointer"
              />
              <span className="text-[10px] font-mono text-[#DFCA95] w-8 text-right">
                {selectedFigure.width || "45%"}
              </span>
            </div>

            {/* Block Alignment Presets (shown when in Break Text mode) */}
            {(selectedFigure.wrap || "break") === "break" && (
              <div className="inline-flex items-center bg-white/10 rounded-lg p-0.5 gap-0.5">
                {[
                  { id: "left", icon: AlignLeft, tip: "Align Left" },
                  { id: "center", icon: AlignCenter, tip: "Align Center" },
                  { id: "right", icon: AlignRight, tip: "Align Right" }
                ].map(({ id, icon: Icon, tip }) => (
                  <button
                    key={id}
                    type="button"
                    title={tip}
                    onClick={() => updateSelectedFigure({ align: id })}
                    className={`p-1 rounded transition-colors cursor-pointer ${
                      selectedFigure.align === id
                        ? "bg-[#C5A059] text-[#001F44]"
                        : "text-slate-200 hover:bg-white/10"
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                  </button>
                ))}
              </div>
            )}

            {/* Caption Input */}
            <input
              type="text"
              value={selectedFigure.caption || ""}
              onChange={(e) => updateSelectedFigure({ caption: e.target.value })}
              placeholder="Add figure caption..."
              className="px-2 py-0.5 rounded-lg bg-white/15 border border-white/20 text-white placeholder:text-slate-300 text-[11px] w-40 focus:outline-none focus:bg-white/20"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={removeSelectedFigure}
              className="px-2 py-0.5 rounded-lg bg-rose-500/20 hover:bg-rose-500 text-rose-200 hover:text-white font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Trash2 className="h-3 w-3" /> Remove
            </button>
            <button
              type="button"
              onClick={() => setSelectedFigure(null)}
              className="p-1 rounded text-slate-300 hover:text-white cursor-pointer"
              title="Done editing image"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {editorNotice && (
        <div className="px-3 py-1.5 bg-amber-50 border-b border-amber-200 text-amber-900 text-[11px] flex items-center justify-between">
          <span>{editorNotice}</span>
          <button type="button" onClick={() => setEditorNotice(null)} className="cursor-pointer">
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* 2. Editable Document Canvas (Word / Docs Page Feel with Internal Scrolling) */}
      <div
        ref={scrollContainerRef}
        onDragOver={(e) => {
          if (e.dataTransfer?.types && Array.from(e.dataTransfer.types).includes("Files")) {
            e.preventDefault();
            setIsDraggingFile(true);
          }
        }}
        onDragLeave={() => setIsDraggingFile(false)}
        onDrop={handleDrop}
        style={isExpanded ? undefined : { minHeight, maxHeight }}
        className={`relative flex-1 min-h-0 overflow-y-auto overscroll-contain transition-colors ${
          isExpanded ? "bg-slate-100 p-4 sm:p-8" : "bg-white"
        } ${isDraggingFile ? "ring-2 ring-inset ring-[#002D62] bg-blue-50/40" : ""}`}
      >
        {isDraggingFile && (
          <div className="absolute inset-0 z-20 bg-[#002D62]/10 backdrop-blur-[1px] flex flex-col items-center justify-center pointer-events-none">
            <div className="px-4 py-2.5 rounded-xl bg-white border-2 border-dashed border-[#002D62] text-[#002D62] text-xs font-bold flex items-center gap-2 shadow-sm">
              <Upload className="h-4 w-4" /> Drop image here to insert into discussion
            </div>
          </div>
        )}

        <div
          className={
            isExpanded
              ? "max-w-3xl mx-auto bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-10 min-h-full"
              : "p-3.5"
          }
        >
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={() => emitChange(false)}
            onBlur={() => {
              saveSelection();
              emitChange(true);
            }}
            onKeyUp={saveSelection}
            onMouseDown={handleEditorMouseDown}
            onDragStart={(e) => {
              if (e.target.closest("img, figure")) e.preventDefault();
            }}
            onClick={handleEditorClick}
            onPaste={handlePaste}
            data-placeholder={placeholder}
            style={{ minHeight: isExpanded ? "65vh" : minHeight }}
            className={`${DOC_PROSE_CLASSES} text-xs sm:text-[13px] outline-none cursor-text empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400 empty:before:pointer-events-none [&_figure:hover]:ring-2 [&_figure:hover]:ring-[#002D62]/40 [&_figure_img]:cursor-grab [&_figure_img:active]:cursor-grabbing`}
          />
        </div>
      </div>

      {/* Live Drop Target Line + Translucent Floating Image Preview while Free-Dragging */}
      {dragGhost && (
        <>
          {dragGhost.dropLine && (
            <div
              style={{
                left: dragGhost.dropLine.left,
                top: dragGhost.dropLine.top,
                width: dragGhost.dropLine.width
              }}
              className="fixed z-[75] pointer-events-none h-0.5 bg-[#002D62] shadow-[0_0_8px_rgba(0,45,98,0.65)] rounded-full"
            >
              <span className="absolute -left-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#C5A059] border-2 border-[#002D62]" />
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#C5A059] border-2 border-[#002D62]" />
            </div>
          )}

          <div
            style={{ left: dragGhost.x + 14, top: dragGhost.y + 14 }}
            className="fixed z-[80] pointer-events-none flex flex-col gap-1.5"
          >
            {dragGhost.src && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={dragGhost.src}
                alt=""
                className="w-36 max-h-24 object-cover rounded-xl border-2 border-[#002D62] shadow-xl opacity-85 bg-white"
              />
            )}
            <div className="px-2.5 py-1 rounded-full bg-[#002D62] text-white text-[10.5px] font-semibold shadow-lg border border-[#C5A059]/60 flex items-center gap-1.5 w-fit">
              <Move className="h-3 w-3 text-[#DFCA95]" />
              <span>{dragGhost.wrapLabel}</span>
              <span className="text-[#DFCA95] font-mono text-[10px]">({dragGhost.width})</span>
            </div>
          </div>
        </>
      )}

      {/* 3. Subtle Bottom Helper Strip */}
      <div className="px-3 py-1.5 bg-[#FAFBFD] border-t border-slate-100 flex items-center justify-between gap-2 text-[10.5px] text-slate-400 shrink-0">
        <span>Tip: Drag any image freely up/down or left/right to wrap text around paragraphs, or paste screenshots (Ctrl+V).</span>
        {isExpanded && (
          <Button
            type="button"
            size="sm"
            onClick={() => setIsExpanded(false)}
            className="h-6 px-3 rounded-lg text-[10.5px] bg-[#002D62] hover:bg-[#001F44] text-white font-bold cursor-pointer"
          >
            Done Expanding
          </Button>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 2. SAFE DOCUMENT VIEWER WITH CLICK-TO-ZOOM LIGHTBOX (FOR STUDENTS)
// ============================================================================
export function TopicDiscussionRenderer({ content = "", className = "" }) {
  const [zoomedImage, setZoomedImage] = useState(null); // { src, caption }

  const sanitizedHtml = sanitizeDiscussionHtml(content);

  useEffect(() => {
    if (!zoomedImage) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setZoomedImage(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomedImage]);

  const handleContentClick = (e) => {
    const img = e.target.closest("img");
    if (!img) return;
    const fig = img.closest("figure");
    const cap = fig?.querySelector("figcaption")?.textContent || img.alt || "";
    setZoomedImage({ src: img.src, caption: cap });
  };

  if (!sanitizedHtml) return null;

  return (
    <>
      <div
        onClick={handleContentClick}
        className={`${DOC_PROSE_CLASSES} text-sm sm:text-[15px] [&_img]:cursor-zoom-in [&_img]:hover:opacity-95 ${className}`}
        dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
      />

      {/* Click-to-Zoom Image Lightbox */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8 animate-in fade-in"
          onClick={() => setZoomedImage(null)}
        >
          <div
            className="relative max-w-5xl max-h-[90vh] flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomedImage(null)}
              className="absolute -top-3 -right-3 h-9 w-9 rounded-full bg-white text-[#002D62] shadow-lg flex items-center justify-center hover:bg-slate-100 cursor-pointer z-10"
              title="Close preview (Esc)"
            >
              <X className="h-4 w-4" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={zoomedImage.src}
              alt={zoomedImage.caption || "Enlarged lesson illustration"}
              className="max-w-full max-h-[80vh] object-contain rounded-2xl border border-white/20 shadow-2xl bg-white"
            />
            {zoomedImage.caption && (
              <div className="px-4 py-1.5 rounded-full bg-black/70 text-white text-xs font-medium inline-flex items-center gap-1.5 border border-white/15">
                <ZoomIn className="h-3.5 w-3.5 text-[#DFCA95]" />
                <span>{zoomedImage.caption}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default TopicDiscussionEditor;
