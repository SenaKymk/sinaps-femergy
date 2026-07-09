import type { Dispatch, SetStateAction } from "react";
import { Eye, EyeOff, Save, ShieldCheck, Trash2 } from "lucide-react";
import { TextInput } from "@/components/forms/TextInput";
import type { UserProfile } from "@/lib/types";

interface ProfileScreenProps {
  apiKey: string;
  showApiKey: boolean;
  userProfile: UserProfile;
  onApiKeyChange: Dispatch<SetStateAction<string>>;
  onClearApiKey: () => void;
  onSaveApiKey: () => void;
  onShowApiKeyChange: Dispatch<SetStateAction<boolean>>;
  onUserProfileChange: Dispatch<SetStateAction<UserProfile>>;
}

export function ProfileScreen({
  apiKey,
  showApiKey,
  userProfile,
  onApiKeyChange,
  onClearApiKey,
  onSaveApiKey,
  onShowApiKeyChange,
  onUserProfileChange
}: ProfileScreenProps) {
  return (
    <div className="mx-auto grid max-w-5xl gap-6 xl:grid-cols-[0.9fr_1.1fr]">
      <section className="panel rounded-lg p-5">
        <p className="text-xs uppercase text-femergy-teal">Kişi bilgileri</p>
        <h2 className="mt-2 text-2xl font-semibold text-white">Profil</h2>
        <div className="mt-5 grid gap-4">
          <TextInput
            label="Ad soyad"
            value={userProfile.fullName}
            onChange={(value) => onUserProfileChange((current) => ({ ...current, fullName: value }))}
          />
          <TextInput
            label="E-posta"
            value={userProfile.email}
            onChange={(value) => onUserProfileChange((current) => ({ ...current, email: value }))}
          />
          <TextInput
            label="Kurum"
            value={userProfile.organization}
            onChange={(value) => onUserProfileChange((current) => ({ ...current, organization: value }))}
          />
          <TextInput
            label="Rol"
            value={userProfile.role}
            onChange={(value) => onUserProfileChange((current) => ({ ...current, role: value }))}
          />
        </div>
      </section>

      <section className="panel rounded-lg p-5">
        <p className="text-xs uppercase text-femergy-teal">AI bağlantısı</p>
        <h2 className="mt-2 text-2xl font-semibold text-white">OpenAI API Key</h2>

        <div className="mt-5 rounded-md border border-white/10 bg-white/5 p-4">
          <label className="text-sm text-slate-300">API key</label>
          <div className="mt-2 flex gap-2">
            <input
              type={showApiKey ? "text" : "password"}
              value={apiKey}
              onChange={(event) => onApiKeyChange(event.target.value)}
              placeholder="sk-..."
              className="min-w-0 flex-1 rounded-md border border-white/10 bg-white px-3 py-3 text-slate-950 outline-none"
            />
            <button
              type="button"
              onClick={() => onShowApiKeyChange((current) => !current)}
              className="grid h-12 w-12 place-items-center rounded-md border border-white/10 bg-white/5 text-slate-200"
              aria-label={showApiKey ? "Gizle" : "Göster"}
              title={showApiKey ? "Gizle" : "Göster"}
            >
              {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onSaveApiKey}
              className="inline-flex items-center gap-2 rounded-md bg-femergy-green px-4 py-2.5 font-semibold text-[#102923]"
            >
              <Save className="h-4 w-4" />
              API key kaydet
            </button>
            <button
              type="button"
              onClick={onClearApiKey}
              className="inline-flex items-center gap-2 rounded-md border border-femergy-danger/40 bg-femergy-danger/10 px-4 py-2.5 font-semibold text-femergy-danger"
            >
              <Trash2 className="h-4 w-4" />
              API key temizle
            </button>
          </div>
        </div>

        <div className="mt-5 flex gap-3 rounded-md border border-femergy-yellow/25 bg-femergy-yellow/10 p-4 text-sm leading-6 text-slate-100">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-femergy-yellow" />
          <p>API key yalnızca bu tarayıcı oturumunda saklanır. Canlı ortamda sunucu tarafı güvenli saklama gerekir.</p>
        </div>
      </section>
    </div>
  );
}
