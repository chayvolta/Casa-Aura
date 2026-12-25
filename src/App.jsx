import React from 'react';
import { useApp } from './context/AppContext';
import PinPadLogin from './components/PinPadLogin';
import Layout from './components/Layout';
import TableMap from './components/TableMap';
import OrderTerminal from './components/OrderTerminal';
import KdsMonitor from './components/KdsMonitor';
import CashierModule from './components/CashierModule';
import ManagerDashboard from './components/ManagerDashboard';
import InventoryModule from './components/InventoryModule';
import MenuManager from './components/MenuManager';

export default function App() {
  const { role, activeTab } = useApp();

  if (!role) {
    return <PinPadLogin />;
  }

  const renderActiveModule = () => {
    switch (activeTab) {
      case 'dashboard':
        return <ManagerDashboard />;
      case 'mesas':
        return <TableMap />;
      case 'pedidos':
        return <OrderTerminal />;
      case 'cocina':
        return <KdsMonitor area="COCINA" />;
      case 'barra':
        return <KdsMonitor area="BARRA" />;
      case 'caja':
        return <CashierModule />;
      case 'inventario':
        return <InventoryModule />;
      case 'menu':
        return <MenuManager />;
      default:
        return <TableMap />;
    }
  };

  return <Layout>{renderActiveModule()}</Layout>;
}
