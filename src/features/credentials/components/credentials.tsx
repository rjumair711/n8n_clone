"use client"


import { formatDistanceToNow } from "date-fns"
import { EmptyView, EntityContainer, EntityHeader, EntityItem, EntityList, EntityPagination, EntitySearch, ErrorView, LoadingView } from "@/components/entity-components"
import React from "react"
import { useRouter } from "next/navigation"
import { useCredentialsParams } from "../hooks/use-credentials-params"
import { useEntitySearch } from "@/hooks/use-entity-search"
import { useRemoveCredential, useSuspenseCredentials } from "../hooks/use-credentials"
import { CredentialType } from "@prisma/client"
import Image from "next/image"
import type { Credential } from "@prisma/client"


export const CredentialsSearch = () => {
    const [params, setParams] = useCredentialsParams()
    const { searchValue, onSearchChange } = useEntitySearch({
        params,
        setParams
    })
    return (
        <EntitySearch
            value={searchValue}
            onChange={onSearchChange}
            placeholder="Search Credentials" />
    )
}


export const CredentialsList = () => {

    const credentials = useSuspenseCredentials()

    return (
        <EntityList
            items={credentials.data.items}
            getKey={(credential) => credential.id}
            renderItem={(credential) => <CredentialItem data={credential} />}
            emptyView={< CredentialEmpty />}
        />
    )
}


export const CredentialsHeader = ({ disabled }: { disabled?: boolean }) => {

    return (
        <>
            <EntityHeader
                title="Credentials"
                description="Create and manage your credentials"
                newButtonHref="/credentials/new"
                newButtonLabel="New credential"
                disabled={disabled}
            />
        </>
    )
}

export const CredentialsPagination = () => {
    const credentials = useSuspenseCredentials()
    const [params, setParams] = useCredentialsParams()


    return (
        <EntityPagination
            disabled={credentials.isFetching}
            totalPages={credentials.data.totalPages}
            page={credentials.data.page}
            onPageChange={(page) => setParams({ ...params, page })} />
    )
}

export const CredentialsContainer = ({
    children
}: {
    children: React.ReactNode
}) => {
    return (
        <EntityContainer
            header={<CredentialsHeader />}
            search={<CredentialsSearch />}
            pagination={<CredentialsPagination />}
        >
            {children}
        </EntityContainer>
    )
}


export const CredentialLoading = () => {
    return <LoadingView message="Loading credential..." />
}

export const CredentialError = () => {
    return <ErrorView message="Error loading credential..." />
}

export const CredentialEmpty = () => {
    const router = useRouter()

    const handleCreate = () => {
        router.push(`/credentials/new`)
    }


    return (
        <EmptyView
            message="You haven't created any credentials yet. Get started by creating first credential"
            onNew={handleCreate}
        />
    )
}

const credentialLogos: Record<CredentialType, string> = {
    [CredentialType.OPENAI]: "/logos/openai.svg",
    [CredentialType.ANTHROPIC]: "/logos/anthropic.svg",
    [CredentialType.GEMINI]: "/logos/gemini.svg",
    [CredentialType.DEEPSEEK]: "/logos/deepseek.svg",
    [CredentialType.KIMI]: "/logos/kimi.svg",
    [CredentialType.QWEN]: "/logos/qwen.svg",
    [CredentialType.SMTP]: "/logos/smtp.jfif",
    [CredentialType.GOOGLE_SHEETS]: "/logos/googleSheet.png",
    [CredentialType.GOOGLE_CALENDAR]: "/logos/calender.png",
    [CredentialType.NOTION]: "/logos/notion.png",
    [CredentialType.TELEGRAM]: "/logos/telegram.jfif",
    [CredentialType.GITHUB]: "/logos/github.svg",
    [CredentialType.AIRTABLE]: "/logos/airtable.svg",
    [CredentialType.POSTGRES]: "/logos/postgres.svg",
    [CredentialType.WHATSAPP]: "/logos/whatsapp.svg",
    [CredentialType.FACEBOOK_PAGE]: "/logos/messenger.svg",
    [CredentialType.INSTAGRAM]: "/logos/instagram.svg",
    [CredentialType.HTTP_BASIC_AUTH]: "/logos/http.svg",
    [CredentialType.HTTP_HEADER_AUTH]: "/logos/http.svg",
    [CredentialType.HTTP_BEARER_AUTH]: "/logos/http.svg",
    [CredentialType.HTTP_QUERY_AUTH]: "/logos/http.svg",
    [CredentialType.GOOGLE_OAUTH2]: "/logos/google.svg",
    [CredentialType.OPENAI_COMPATIBLE]: "/logos/chat-model.svg",
    [CredentialType.TWILIO]: "/logos/twilio.svg",
    [CredentialType.JIRA]: "/logos/jira.svg",
    [CredentialType.HUBSPOT]: "/logos/hubspot.svg",
    [CredentialType.SHOPIFY]: "/logos/shopify.svg",
    [CredentialType.WOOCOMMERCE]: "/logos/woocommerce.svg",
    [CredentialType.WORDPRESS]: "/logos/wordpress.svg",
    [CredentialType.GOOGLE_SEARCH_CONSOLE]: "/logos/google-search-console.svg",
    [CredentialType.LINKEDIN]: "/logos/linkedin.svg",
    [CredentialType.S3]: "/logos/s3-storage.svg",
    [CredentialType.YOUTUBE]: "/logos/youtube.svg",
    [CredentialType.CREATOMATE]: "/logos/render-video.svg",
    [CredentialType.JSON2VIDEO]: "/logos/render-video.svg",
    [CredentialType.REDDIT]: "/logos/reddit.svg",
    [CredentialType.HUNTER]: "/logos/hunter.svg",
    [CredentialType.MYSQL]: "/logos/mysql.svg",
    [CredentialType.RESEND]: "/logos/resend.svg",
    [CredentialType.SENDGRID]: "/logos/sendgrid.svg",
    [CredentialType.TAVILY]: "/logos/web-search.svg",
    [CredentialType.BRAVE_SEARCH]: "/logos/web-search.svg",
    [CredentialType.JINA_READER]: "/logos/web-page.svg",
    [CredentialType.COHERE]: "/logos/chat-model.svg",
    [CredentialType.FIRECRAWL]: "/logos/web-page.svg",
    [CredentialType.BROWSER]: "/logos/web-page.svg",
    [CredentialType.SALESFORCE]: "/logos/salesforce.svg",
    [CredentialType.SSH]: "/logos/ssh.svg",
}

export const CredentialItem = ({
    data,
}: {
    // What the server sends: never the secret
    data: Pick<Credential, "id" | "name" | "type" | "createdAt" | "updatedAt">
}) => {
    const removeCredential = useRemoveCredential()
    const handleRemove = () => {
        removeCredential.mutate({ id: data.id })
    }

    const logos = credentialLogos[data.type] || "/logos/openai.svg"

    return (
        <EntityItem
            href={`/credentials/${data.id}`}
            title={data.name}
            subtitle={
                <>
                    Updated {formatDistanceToNow(data.updatedAt, { addSuffix: true })}{" "}
                    &bull; Created{" "}
                    {formatDistanceToNow(data.createdAt, { addSuffix: true })}
                </>
            }
            image={
                <div className="size-8 flex items-center justify-center">
                    <Image src={logos} alt={data.type} width={20} height={20} />
                </div>
            }
            onRemove={handleRemove}
            removeWarning="Workflows that use this credential fail until you pick another one in their nodes. This cannot be undone."
            isRemoving={removeCredential.isPending}
        />
    )
}