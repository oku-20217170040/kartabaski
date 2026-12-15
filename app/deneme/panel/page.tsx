import { redirect } from 'next/navigation';

// Yönetim artık panelin içinde; eski adres oraya yönlenir (panel kendi içinde deneme çerezini denetler).
export default function DenemePanelPage() {
  redirect('/admin/hediyelik');
}
