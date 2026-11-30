import { CredentialForm } from "@/features/credentials/components/credential";
import { requireAuth } from "@/lib/auth-utils"
import { CredentialType } from "@prisma/client"


// ?type=: the kind of credential the node asked for (AddCredentialLink)
const Page = async ({ searchParams }: { searchParams: Promise<{ type?: string | string[] }> }) => {

    await requireAuth();

    const { type } = await searchParams;
    const initialType = Object.values(CredentialType).find((value) => value === type);

    return (
        <div className="p-4 md:px-10 md:py-6 h-full">
            <div className="mx-auto max-w-md w-full flex flex-col gap-y-8 h-full">
                <CredentialForm initialType={initialType} />
            </div>
        </div>
    )
}

export default Page