/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, KeyboardEvent } from "react";
import { Play, RotateCcw, AlertCircle, CheckCircle, Terminal } from "lucide-react";
import { apiFetch } from "../api";

interface CodeEditorProps {
  code: string;
  onChange: (newCode: string) => void;
  language: string;
  challengeTitle: string;
  challengeDescription: string;
  starterCode: string;
  timeLimit?: string;
}

export default function CodeEditor({
  code,
  onChange,
  language,
  challengeTitle,
  challengeDescription,
  starterCode,
}: CodeEditorProps) {
  const [terminalOutput, setTerminalOutput] = useState<string>("Console ready. Press 'Run Code' to compile and validate.");
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [runSuccess, setRunSuccess] = useState<boolean | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineCount = code.split("\n").length;

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const start = e.currentTarget.selectionStart;
      const end = e.currentTarget.selectionEnd;
      const newValue = code.substring(0, start) + "    " + code.substring(end);
      onChange(newValue);
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 4;
        }
      }, 0);
    }
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    setTerminalOutput("Compiling and running…");
    setRunSuccess(null);
    try {
      const response = await apiFetch("/api/code/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, language }),
      });
      const data = await response.json();
      setTerminalOutput(data.output);
      setRunSuccess(data.success);
    } catch (err: any) {
      setTerminalOutput(`Execution error: ${err.message || err}`);
      setRunSuccess(false);
    } finally {
      setIsRunning(false);
    }
  };

  const handleResetCode = () => {
    if (confirm("Reset code to the original starter template?")) {
      onChange(starterCode);
      setTerminalOutput("Code reset to starter template.");
      setRunSuccess(null);
    }
  };

  return (
    <div id="code-editor-workspace" className="flex flex-col h-full overflow-hidden" style={{ background: "#F5F5EF" }}>

      {/* ── IDE Topbar ── */}
      <div
        className="flex items-center justify-between px-4 py-2.5 shrink-0"
        style={{ background: "#fff", borderBottom: "1.5px solid #E8E8E2" }}
      >
        {/* macOS-style traffic lights + language label */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full" style={{ background: "#FF5F57" }} />
            <span className="w-3 h-3 rounded-full" style={{ background: "#FEBC2E" }} />
            <span className="w-3 h-3 rounded-full" style={{ background: "#28C840" }} />
          </div>
          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#9394A0" }}>
            IDE Workspace · {language.toUpperCase()}
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleResetCode}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition"
            style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#9394A0" }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            onClick={handleRunCode}
            disabled={isRunning}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold transition disabled:opacity-60"
            style={{ background: "#C8F04D", color: "#1A1A2E" }}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {isRunning ? "Running…" : "Run Code"}
          </button>
        </div>
      </div>

      {/* ── Editor body: problem | code + console ── */}
      <div className="flex flex-col lg:flex-row flex-1 min-h-0">

        {/* Problem description panel — light cream */}
        <div
          className="w-full lg:w-5/12 flex flex-col overflow-y-auto shrink-0 max-h-[260px] lg:max-h-none"
          style={{ background: "#fff", borderRight: "1.5px solid #E8E8E2" }}
        >
          <div className="p-5 flex-1">
            <h3 className="text-base font-bold mb-3" style={{ color: "#1A1A2E" }}>
              {challengeTitle}
            </h3>
            <div
              className="text-sm leading-relaxed whitespace-pre-wrap"
              style={{ color: "#5C5F72" }}
            >
              {challengeDescription}
            </div>
          </div>

          {/* Bottom hint strip */}
          <div
            className="px-5 py-3 shrink-0"
            style={{ borderTop: "1px solid #F0F0EA" }}
          >
            <p className="text-[11px] flex items-center gap-1.5" style={{ color: "#C8C8C0" }}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: "#7C53E8" }} />
              Type or speak your response to the AI interviewer
            </p>
          </div>
        </div>

        {/* Code + console panel — dark editor */}
        <div className="w-full lg:w-7/12 flex flex-col min-h-0" style={{ background: "#1A1A2E" }}>

          {/* Editor area with line numbers */}
          <div className="flex flex-1 min-h-0 overflow-hidden">
            {/* Line numbers */}
            <div
              className="w-10 shrink-0 pt-4 select-none text-right pr-3 font-mono text-xs leading-6"
              style={{ background: "#141425", color: "#4A4A6A" }}
            >
              {Array.from({ length: Math.max(15, lineCount) }).map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>

            {/* Textarea */}
            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 p-4 font-mono text-xs leading-6 focus:outline-none resize-none overflow-y-auto"
              style={{ background: "#1A1A2E", color: "#E8E8F0", caretColor: "#C8F04D" }}
              placeholder="// Write your solution here…"
              spellCheck={false}
            />
          </div>

          {/* Console / Terminal */}
          <div className="h-36 shrink-0 flex flex-col" style={{ borderTop: "1px solid #2D2D46" }}>
            {/* Console header */}
            <div
              className="flex items-center justify-between px-4 py-2 shrink-0"
              style={{ background: "#141425", borderBottom: "1px solid #2D2D46" }}
            >
              <div className="flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5" style={{ color: "#C8F04D" }} />
                <span className="text-[10px] font-mono uppercase tracking-wider" style={{ color: "#4A4A6A" }}>
                  Execution Console
                </span>
              </div>
              <div>
                {runSuccess === true && (
                  <span className="flex items-center gap-1 text-[10px] font-semibold" style={{ color: "#C8F04D" }}>
                    <CheckCircle className="w-3 h-3" />
                    Passed
                  </span>
                )}
                {runSuccess === false && (
                  <span className="flex items-center gap-1 text-[10px] font-semibold" style={{ color: "#F87171" }}>
                    <AlertCircle className="w-3 h-3" />
                    Failed
                  </span>
                )}
              </div>
            </div>

            {/* Console output */}
            <pre
              className="flex-1 p-3 font-mono text-[11px] leading-relaxed overflow-y-auto whitespace-pre-wrap select-text"
              style={{ color: "#8A8FA8", background: "#1A1A2E" }}
            >
              {terminalOutput}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
