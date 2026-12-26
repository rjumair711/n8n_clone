import { SettingsSection } from "@/features/settings/components/settings-section";
import { ProfileSection } from "@/features/settings/components/sections/profile-section";
import { NotificationsCard } from "@/features/settings/components/notifications-card";
import { ThemeCard } from "@/components/theme/theme-card";
import { CookieSettingsCard } from "@/features/analytics/components/cookie-settings-card";

const Page = () => (
    <SettingsSection slug="profile">
        <div className="space-y-6">
            <ProfileSection />
            <ThemeCard />
            <NotificationsCard />
            <CookieSettingsCard />
        </div>
    </SettingsSection>
);

export default Page;
