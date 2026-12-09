import { PageIntro } from '../components/common/PageIntro';
import { ProfileForm } from '../components/forms/ProfileForm';
import type { Session } from '../features/auth/authTypes';

export function ProfilePage({ session, onSave, onSignOut }: { session: Session; onSave: (details: { name?: string; email?: string; password?: string }) => Promise<void>; onSignOut: () => void }) {
  return <section className="page-section"><PageIntro eyebrow="YOUR ACCOUNT" title="A little more you." description="Keep your account details current. Your listening, your way." /><ProfileForm session={session} onSave={onSave} onSignOut={onSignOut} /></section>;
}
