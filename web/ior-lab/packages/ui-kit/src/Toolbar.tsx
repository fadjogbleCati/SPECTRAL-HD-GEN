"use client";
import { useEffect, useState, type RefObject } from "react";
import { downloadJson, downloadText, exportCanvasPng } from "./export";

export interface ToolbarProps {
  /** Element that goes fullscreen and that holds the canvas for PNG export. */
  target: RefObject<HTMLElement | null>;
  /** Base name for exported files, e.g. "app-001-julia151". */
  fileBase: string;
  onReset: () => void;
  /** Parameters and results for the JSON export. */
  getJson: () => unknown;
  /** CSV text for the CSV export (results or elements). */
  getCsv: () => string;
  /** A shareable link with the parameters in the hash. */
  getUrl: () => string;
}

export function Toolbar({ target, fileBase, onReset, getJson, getCsv, getUrl }: ToolbarProps) {
  const [isFull, setIsFull] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    const onChange = () => setIsFull(document.fullscreenElement === target.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, [target]);

  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 2500);
    return () => clearTimeout(t);
  }, [note]);

  const toggleFull = async () => {
    const el = target.current;
    if (!el) return;
    if (document.fullscreenElement) await document.exitFullscreen();
    else await el.requestFullscreen?.();
  };

  const copyUrl = async () => {
    const url = getUrl();
    try {
      await navigator.clipboard.writeText(url);
      setNote("Link copied");
    } catch {
      window.prompt("Copy this link", url);
    }
  };

  return (
    <div className="iorl-toolbar" role="toolbar" aria-label="View and export">
      <button type="button" onClick={onReset} data-testid="reset">
        Reset
      </button>
      <button type="button" onClick={toggleFull} aria-pressed={isFull}>
        {isFull ? "Exit fullscreen" : "Fullscreen"}
      </button>
      <span className="iorl-toolbar-sep" aria-hidden />
      <span className="iorl-toolbar-label">Export</span>
      <button type="button" onClick={() => downloadJson(getJson(), `${fileBase}.json`)} data-testid="export-json">
        JSON
      </button>
      <button type="button" onClick={() => downloadText(getCsv(), `${fileBase}.csv`, "text/csv")} data-testid="export-csv">
        CSV
      </button>
      <button
        type="button"
        onClick={() => {
          if (!exportCanvasPng(target.current, `${fileBase}.png`)) setNote("No view to export");
        }}
        data-testid="export-png"
      >
        PNG
      </button>
      <button type="button" onClick={copyUrl} data-testid="export-url">
        URL
      </button>
      {note ? (
        <span className="iorl-toolbar-note" role="status">
          {note}
        </span>
      ) : null}
    </div>
  );
}
