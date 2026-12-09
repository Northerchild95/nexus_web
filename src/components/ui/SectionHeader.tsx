import Reveal from "./Reveal";

export default function SectionHeader({ title, lead }: { title: string; lead?: string }) {
  return (
    <Reveal className="max-w-2xl">
      <h2 className="text-heading font-bold">{title}</h2>
      {lead && <p className="mt-4 text-body text-muted">{lead}</p>}
    </Reveal>
  );
}
