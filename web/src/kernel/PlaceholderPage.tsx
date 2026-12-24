type PlaceholderPageProps = {
  title: string;
  body: string;
};

export function PlaceholderPage({ title, body }: PlaceholderPageProps) {
  return (
    <section className="panel">
      <p className="eyebrow">Coming in a later chunk</p>
      <h1>{title}</h1>
      <p className="lede">{body}</p>
    </section>
  );
}
