export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="z-10 max-w-5xl w-full items-center justify-between font-mono text-sm">
        <h1 className="text-4xl font-bold mb-8 text-center">
          Katopia Test Next.js App
        </h1>

        <div className="mb-8 grid text-center lg:max-w-5xl lg:w-full lg:mb-0 lg:grid-cols-3 lg:text-left gap-4">
          <a
            href="/posts"
            className="group rounded-lg border border-transparent px-5 py-4 transition-colors hover:border-gray-300 hover:bg-gray-100"
          >
            <h2 className="mb-3 text-2xl font-semibold">
              게시물 목록
            </h2>
            <p className="m-0 max-w-[30ch] text-sm opacity-50">
              최근 게시물을 확인하세요
            </p>
          </a>

          <a
            href="/search"
            className="group rounded-lg border border-transparent px-5 py-4 transition-colors hover:border-gray-300 hover:bg-gray-100"
          >
            <h2 className="mb-3 text-2xl font-semibold">
              검색
            </h2>
            <p className="m-0 max-w-[30ch] text-sm opacity-50">
              게시물을 검색하세요
            </p>
          </a>

          <a
            href="/api/health"
            className="group rounded-lg border border-transparent px-5 py-4 transition-colors hover:border-gray-300 hover:bg-gray-100"
          >
            <h2 className="mb-3 text-2xl font-semibold">
              헬스체크
            </h2>
            <p className="m-0 max-w-[30ch] text-sm opacity-50">
              서버 상태를 확인하세요
            </p>
          </a>
        </div>

        <div className="mt-8 p-4 bg-gray-100 rounded-lg">
          <h3 className="text-xl font-semibold mb-2">Break Point Test App</h3>
          <p className="text-sm">
            이 애플리케이션은 K6 부하 테스트를 위한 테스트 앱입니다.
          </p>
        </div>
      </div>
    </main>
  );
}
