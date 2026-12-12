"use client";

import { InputRule, Node, mergeAttributes, type JSONContent } from "@tiptap/core";
import Bold from "@tiptap/extension-bold";
import Code from "@tiptap/extension-code";
import Document from "@tiptap/extension-document";
import HardBreak from "@tiptap/extension-hard-break";
import Heading from "@tiptap/extension-heading";
import Italic from "@tiptap/extension-italic";
import Link from "@tiptap/extension-link";
import { BulletList, ListItem, OrderedList } from "@tiptap/extension-list";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, useEditorState, type ReactNodeViewProps } from "@tiptap/react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { useEffect, useRef, useState } from "react";
import Md from "@/components/bloecke/Md";
import { ausMarkdown, zuMarkdown } from "@/lib/baukasten/markdown";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/**
 * Text-Editor für Markdown-Felder im Baukasten (Text, Kasten): Tiptap mit fett, kursiv, Code, Listen, Links und
 * Formeln (KaTeX). Gespeichert wird weiter Markdown (lib/baukasten/markdown.ts) – die Lernseite zeigt es wie bisher.
 * „$x^2$“ tippen ergibt eine Formel; ein Klick auf eine Formel öffnet sie zum Bearbeiten.
 * Was der Editor nicht kennt (Tabellen …), bleibt ein Markdown-Stück und ist per Klick als Text bearbeitbar.
 * Umschalter „Markdown“: der ganze Text als Textfeld.
 */

function formelHtml(latex: string, block: boolean) {
  try {
    return katex.renderToString(latex || "\\square", { displayMode: block, throwOnError: false, strict: "ignore" });
  } catch {
    return latex;
  }
}

/** Formel (im Text oder abgesetzt) als Knoten mit eigener Ansicht */
function FormelAnsicht({ node, updateAttributes, deleteNode, selected, editor }: ReactNodeViewProps) {
  const t = TEXTE[useSprache()];
  const block = node.type.name === "formelBlock";
  const latex = String(node.attrs.latex ?? "");
  const [offen, setOffen] = useState(latex === "");
  const [wert, setWert] = useState(latex);
  const fertig = () => {
    setOffen(false);
    if (!wert.trim()) deleteNode();
    else updateAttributes({ latex: wert.trim() });
    editor.commands.focus();
  };
  return (
    <NodeViewWrapper as={block ? "div" : "span"} className={`bk-te-formel${block ? " block" : ""}${selected ? " gewaehlt" : ""}`} data-latex={latex}>
      {offen ? (
        <span className="bk-te-formel-eingabe" contentEditable={false}>
          <input
            autoFocus
            value={wert}
            aria-label={t.formel}
            placeholder={t.formelPlatzhalter}
            onChange={(e) => setWert(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                fertig();
              }
              if (e.key === "Escape") {
                e.preventDefault();
                setWert(latex);
                setOffen(false);
                if (!latex) deleteNode();
              }
            }}
            onBlur={fertig}
          />
          <span className="bk-te-formel-vorschau" dangerouslySetInnerHTML={{ __html: formelHtml(wert, block) }} />
        </span>
      ) : (
        <span
          role="button"
          tabIndex={0}
          title={t.formelBearbeiten}
          contentEditable={false}
          onClick={() => {
            setWert(latex);
            setOffen(true);
          }}
          dangerouslySetInnerHTML={{ __html: formelHtml(latex, block) }}
        />
      )}
    </NodeViewWrapper>
  );
}

/** Markdown-Stück (z. B. Tabelle): angezeigt wie auf der Seite, per Klick als Text bearbeitbar */
function RohAnsicht({ node, updateAttributes, deleteNode, selected }: ReactNodeViewProps) {
  const t = TEXTE[useSprache()];
  const md = String(node.attrs.md ?? "");
  const [offen, setOffen] = useState(false);
  const [wert, setWert] = useState(md);
  return (
    <NodeViewWrapper className={`bk-te-roh${selected ? " gewaehlt" : ""}`} contentEditable={false}>
      {offen ? (
        <div className="bk-te-roh-eingabe">
          <textarea autoFocus rows={Math.min(14, wert.split("\n").length + 1)} value={wert} aria-label="Markdown" onChange={(e) => setWert(e.target.value)} />
          <button
            type="button"
            className="knopf klein"
            onClick={() => {
              setOffen(false);
              if (!wert.trim()) deleteNode();
              else updateAttributes({ md: wert });
            }}
          >
            {t.fertig}
          </button>
        </div>
      ) : (
        <div role="button" tabIndex={0} title={t.alsMarkdown} onClick={() => (setWert(md), setOffen(true))}>
          <Md text={md} />
        </div>
      )}
    </NodeViewWrapper>
  );
}

const nurEingaben = ({ event }: { event: Event }) => event.target instanceof HTMLElement && Boolean(event.target.closest("input, textarea, button"));

const Formel = Node.create({
  name: "formel",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  addAttributes: () => ({ latex: { default: "" } }),
  parseHTML: () => [{ tag: "span[data-formel]" }],
  renderHTML: ({ HTMLAttributes }) => ["span", mergeAttributes(HTMLAttributes, { "data-formel": "" })],
  addNodeView: () => ReactNodeViewRenderer(FormelAnsicht, { stopEvent: nurEingaben }),
  addInputRules() {
    // „$a^2$“ getippt → Formel (das zweite $ schließt)
    return [
      new InputRule({
        find: /(?:^|[\s(])\$([^$\s][^$]*)\$$/,
        handler: ({ state, range, match }) => {
          const start = range.from + match[0].indexOf("$");
          state.tr.replaceWith(start, range.to, this.type.create({ latex: match[1] }));
        },
      }),
    ];
  },
});

const FormelBlock = Node.create({
  name: "formelBlock",
  group: "block",
  atom: true,
  selectable: true,
  addAttributes: () => ({ latex: { default: "" } }),
  parseHTML: () => [{ tag: "div[data-formel-block]" }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes, { "data-formel-block": "" })],
  addNodeView: () => ReactNodeViewRenderer(FormelAnsicht, { stopEvent: nurEingaben }),
});

const MdRoh = Node.create({
  name: "mdRoh",
  group: "block",
  atom: true,
  selectable: true,
  addAttributes: () => ({ md: { default: "" } }),
  parseHTML: () => [{ tag: "div[data-md-roh]" }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes, { "data-md-roh": "" })],
  addNodeView: () => ReactNodeViewRenderer(RohAnsicht, { stopEvent: nurEingaben }),
});

const ERWEITERUNGEN = [
  Document,
  Paragraph,
  Text,
  Bold,
  Italic,
  Code,
  HardBreak,
  Heading.configure({ levels: [1, 2, 3, 4, 5, 6] }),
  BulletList,
  OrderedList,
  ListItem,
  Link.configure({ openOnClick: false, autolink: false, protocols: ["http", "https", "mailto"], HTMLAttributes: { rel: "noopener noreferrer nofollow", target: null } }),
  Formel,
  FormelBlock,
  MdRoh,
];

const leer: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };

export default function TextEditor({ value, onChange, label, readOnly = false, name }: { value: string; onChange: (md: string) => void; label: string; readOnly?: boolean; name?: string }) {
  const t = TEXTE[useSprache()];
  const [markdown, setMarkdown] = useState(false);
  const letzt = useRef(value);
  const editor = useEditor({
    extensions: ERWEITERUNGEN,
    content: ausMarkdown(value) ?? leer,
    editable: !readOnly,
    immediatelyRender: false,
    editorProps: { attributes: { class: "bk-te-flaeche md", "aria-label": label, "aria-multiline": "true", role: "textbox", ...(name ? { "data-feld": name } : {}) } },
    onUpdate: ({ editor: e }) => {
      const md = zuMarkdown(e.getJSON());
      if (md === letzt.current) return;
      letzt.current = md;
      onChange(md);
    },
  });
  // Wert von außen geändert (Rückgängig, KI, andere Ansicht): Editor nachziehen, ohne erneut zu melden
  useEffect(() => {
    if (!editor || value === letzt.current) return;
    letzt.current = value;
    editor.commands.setContent(ausMarkdown(value) ?? leer, { emitUpdate: false });
  }, [editor, value]);

  const stand = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e ? { fett: e.isActive("bold"), kursiv: e.isActive("italic"), code: e.isActive("code"), liste: e.isActive("bulletList"), nummern: e.isActive("orderedList"), link: e.isActive("link") } : null,
  });

  const knopf = (titel: string, inhalt: React.ReactNode, aktiv: boolean | undefined, tun: () => void) => (
    <button type="button" className={`bk-te-knopf${aktiv ? " aktiv" : ""}`} title={titel} aria-label={titel} aria-pressed={Boolean(aktiv)} disabled={readOnly || markdown || !editor} onMouseDown={(e) => e.preventDefault()} onClick={tun}>
      {inhalt}
    </button>
  );

  return (
    <div className="bk-te">
      <div className="bk-te-leiste" role="toolbar" aria-label={t.format(label)}>
        {knopf(t.fett, <b>{t.fettZeichen}</b>, stand?.fett, () => editor?.chain().focus().toggleBold().run())}
        {knopf(t.kursiv, <i>{t.kursivZeichen}</i>, stand?.kursiv, () => editor?.chain().focus().toggleItalic().run())}
        {knopf(t.code, <code>{"<>"}</code>, stand?.code, () => editor?.chain().focus().toggleCode().run())}
        {knopf(t.liste, "•", stand?.liste, () => editor?.chain().focus().toggleBulletList().run())}
        {knopf(t.nummern, "1.", stand?.nummern, () => editor?.chain().focus().toggleOrderedList().run())}
        {knopf(t.link, "↗", stand?.link, () => {
          if (!editor) return;
          if (editor.isActive("link")) return void editor.chain().focus().unsetLink().run();
          const url = window.prompt(t.adresse);
          if (url && /^(https?:\/\/|mailto:)/i.test(url.trim())) editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
        })}
        {knopf(t.formelImText, "∑", false, () => editor?.chain().focus().insertContent({ type: "formel", attrs: { latex: "" } }).run())}
        {knopf(t.formelAbgesetzt, "∫", false, () => editor?.chain().focus().insertContent({ type: "formelBlock", attrs: { latex: "" } }).run())}
        <span className="bk-te-luecke" />
        <button type="button" className={`bk-te-knopf${markdown ? " aktiv" : ""}`} aria-pressed={markdown} title={t.alsMarkdown} onClick={() => setMarkdown((m) => !m)}>
          Markdown
        </button>
      </div>
      {markdown ? (
        <textarea
          className="bk-te-markdown"
          aria-label={`${label} (Markdown)`}
          value={value}
          rows={Math.min(18, Math.max(4, value.split("\n").length + 1))}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <EditorContent editor={editor} />
      )}
    </div>
  );
}
