import type { Metadata } from 'next';
import 'leaflet/dist/leaflet.css';
import './globals.css';
import Navbar from '../components/Navbar';
import EmergencyAlertModal from '../components/Alert/EmergencyAlertModal';
import ActiveAlertBanner from '../components/Alert/ActiveAlertBanner';
import ClientInitializer from '../components/Common/ClientInitializer';

export const metadata: Metadata = {
  title: 'Smart Ambulance Emergency Mobility Platform',
  description: 'Real-time road alert and lane clearance system helping ambulances navigate traffic safely.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-red-500 selection:text-white">
        <ClientInitializer />
        <Navbar />
        <EmergencyAlertModal />
        <ActiveAlertBanner />
        <main className="relative min-h-[calc(100vh-65px)]">
          {children}
        </main>
      </body>
    </html>
  );
}
