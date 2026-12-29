import Link from 'next/link';
import { Icon } from './Icon';

const TABS = [['/', 'Fridge', 'fridge'], ['/mine', 'My jobs', 'list'], ['/board', 'Scores', 'trophy'], ['/family', 'Family', 'people']] as const;

export function Nav({ on }: { on: (typeof TABS)[number][0] }) {
  return (
    <nav className="nav" aria-label="Main">
      {TABS.map(([href, label, icon]) => <Link key={href} href={href} aria-current={on === href ? 'page' : undefined}><Icon name={icon} />{label}</Link>)}
      <Link href="/add" className="nav-add" aria-label="Add job"><Icon name="plus" size={20} />Add</Link>
    </nav>
  );
}
export function BackHeader({ title, href = '/' }: { title: string; href?: string }) {
  return <header className="back-header"><Link href={href} aria-label="Back"><Icon name="back" /></Link><h1>{title}</h1></header>;
}
