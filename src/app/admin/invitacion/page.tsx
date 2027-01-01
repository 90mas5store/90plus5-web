import InvitationForm from '@/components/admin/security/InvitationForm';

export default async function AdminInvitationPage({ searchParams }: { searchParams: Promise<{ token_hash?: string; type?: string }> }) {
    const { token_hash, type } = await searchParams;
    return (
        <InvitationForm
            tokenHash={typeof token_hash === 'string' ? token_hash : ''}
            type={type === 'recovery' ? 'recovery' : 'invite'}
        />
    );
}
