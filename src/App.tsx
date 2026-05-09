import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import DashboardOverview from './components/DashboardOverview';
import Incidents from './components/Incidents';
import HttpTraffic from './components/HttpTraffic';
import ThreatIntel from './components/ThreatIntel';
import NetworkAssets from './components/NetworkAssets';
import DetectionRules from './components/DetectionRules';
import HoneypotTraps from './components/HoneypotTraps';
import AuditLogs from './components/AuditLogs';
import UserSessions from './components/UserSessions';
import CopilotChat from './components/CopilotChat';
import WafIntegrations from './components/WafIntegrations';
import NetworkScanner from './components/NetworkScanner';

export default function App() {
  const [activeTab, setActiveTab] = useState('Overview');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const renderContent = () => {
    switch (activeTab) {
      case 'Overview':
        return <DashboardOverview />;
      case 'Incidents':
        return <Incidents />;
      case 'Network Assets':
        return <NetworkAssets />;
      case 'Audit Logs':
        return <AuditLogs />;
      case 'User Sessions':
        return <UserSessions />;
      case 'Detection Rules':
        return <DetectionRules />;
      case 'HTTP Traffic':
        return <HttpTraffic />;
      case 'Threat Intel':
        return <ThreatIntel />;
      case 'Honeypot Traps':
        return <HoneypotTraps />;
      case 'WAF Integrations':
        return <WafIntegrations />;
      case 'Local Network Scanner':
        return <NetworkScanner />;
      default:
        return (
          <div className="flex items-center justify-center h-full min-h-[400px] border border-slate-800 rounded-xl bg-slate-800/50 backdrop-blur-sm shadow-xl">
            <div className="text-center space-y-3">
              <h2 className="text-2xl font-semibold text-slate-200">{activeTab} Module</h2>
              <p className="text-slate-400">This module is currently initializing in the simulation environment...</p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="flex h-screen bg-slate-900 text-slate-300 font-sans overflow-hidden">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} isOpen={isMobileMenuOpen} setIsOpen={setIsMobileMenuOpen} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header activeTab={activeTab} onMenuClick={() => setIsMobileMenuOpen(true)} />
        <main className="flex-1 overflow-auto p-4 lg:p-6 bg-slate-900">
          <div className="max-w-7xl mx-auto space-y-6">
            {renderContent()}
          </div>
        </main>
        <CopilotChat />
      </div>
    </div>
  );
}
