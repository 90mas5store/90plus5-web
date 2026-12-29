import InvitationForm from '@/components/admin/security/InvitationForm';

export default function AdminInvitationPage({ searchParams }: { searchParams: { token_hash?: string; type?: string } }) {
    return (
        <InvitationForm
            tokenHash={typeof searchParams.token_hash === 'string' ? searchParams.token_hash : ''}
            type={searchParams.type === 'recovery' ? 'recovery' : 'invite'}
        />
    );
}
