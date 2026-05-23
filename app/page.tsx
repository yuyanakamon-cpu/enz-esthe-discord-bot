export default function Home() {
  return (
    <main style={{ fontFamily: "system-ui", padding: 40, maxWidth: 720, margin: "0 auto" }}>
      <h1>enz-esthe Discord Bridge</h1>
      <p>Discord の <code>/claude &lt;指示&gt;</code> を GitHub Issue 作成にブリッジするエンドポイント。</p>
      <p>POST → <code>/api/discord</code> (Discord interactions専用)</p>
      <p>Status: Running ✅</p>
    </main>
  );
}
