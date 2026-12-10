export default function OfflinePage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-[#F6F5F0] text-[#141A17]">
      <div className="max-w-md w-full rounded-2xl border border-[#141A17]/10 bg-white p-8 shadow-sm text-center space-y-4">
        <div className="mx-auto w-12 h-12 rounded-full bg-[#0F2922]/10 flex items-center justify-center text-[#0F2922] font-bold text-xl">
          ⚡
        </div>
        <h1 className="text-2xl font-semibold">You are offline</h1>
        <p className="text-sm text-[#141A17]/70">
          TariffIQ cannot reach the server right now. Any meter readings you
          submit while offline will be saved locally and synced automatically
          when your connection returns.
        </p>
      </div>
    </main>
  );
}
