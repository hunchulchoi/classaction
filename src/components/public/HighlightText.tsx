import { splitHighlights } from '../../search/highlight'

export function HighlightText({ text, query }: { text: string; query: string }) {
  return <>{splitHighlights(text, query).map((part, index) => part.match
    ? <mark className="search-highlight" key={index}>{part.text}</mark>
    : part.text)}</>
}
