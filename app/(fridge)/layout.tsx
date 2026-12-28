import { FridgeProvider } from '@/components/Fridge';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <FridgeProvider>{children}</FridgeProvider>;
}
