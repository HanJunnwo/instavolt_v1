import { Dashboard } from '@/components/Dashboard';
import { MqttProvider } from '@/components/MqttProvider';

export default function Home() {
  return (
    <MqttProvider>
      <main className="min-h-screen relative overflow-hidden">
        {/* Background Gradients */}
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-brand-600/20 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-600/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-indigo-600/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="relative z-10 pt-4 md:pt-8 pb-12">
          <Dashboard />
        </div>
      </main>
    </MqttProvider>
  );
}
