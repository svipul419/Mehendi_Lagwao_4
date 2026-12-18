import Link from "next/link";

export default function NotFound() {
  return (
    <main className="notfound">
      <p className="eyebrow">404</p>
      <h1>This page could not be found</h1>
      <p><Link className="btn" href="/">Back to home</Link></p>
    </main>
  );
}
