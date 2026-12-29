import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { SkeletonRows } from "./Skeleton";
import type { Auth } from "../auth/useAuth";
import { AccountDialog } from "./AccountDialog";
import { BackButton } from "./BackButton";
import { SignInDialog } from "./SignInDialog";
import type { LeaderboardProfileState } from "../lib/useLeaderboardProfile";
import { resetScreenTips } from "../lib/tutorial";
import { chooseTheme, THEME_PREFERENCES, themePreference, type ThemePreference } from "../lib/theme";
import { APP_ICONS, chooseAppIcon, savedAppIcon, type AppIcon } from "../lib/appIcon";
import { deviceLanguage, LANGUAGES, savedLanguage, t, type Language } from "../i18n";

interface Props {
  auth: Auth;
  treeName: string;
  playerLevelName?: string | null;
  onChangeLevel?: () => void;
  onCopy: () => void;
  onReset: () => void;
  onLanguage: (code: Language | null) => void;
  onDeleted: () => void;
  leaderboard?: LeaderboardProfileState;
  onMessage?: (text: string) => void;
  onEditProfile?: () => void;
  showAll?: boolean;
  onShowAll?: (on: boolean) => void;
  onReplayTutorial?: () => void;
  onBack?: () => void;
}

export function SettingsScreen({ auth, treeName, playerLevelName, onChangeLevel, onCopy, onReset, onLanguage, onDeleted, leaderboard, onMessage, onEditProfile, showAll = false, onShowAll, onReplayTutorial, onBack }: Props) {
  const [signInOpen, setSignInOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const { account } = auth;
  const showAccount = auth.configured && !auth.loading;

  return (
    <div className="screen">
      <div className="screen-head">
        {onBack && <BackButton onClick={onBack} />}
        <h1 className="screen-title">{t.tabs.settings}</h1>
      </div>

      {onChangeLevel && (
        <Group title={t.settings.training}>
          <Row label={t.settings.yourLevel} value={playerLevelName ?? t.settings.pickLevel} chevron onClick={onChangeLevel} />
        </Group>
      )}

      {auth.configured && auth.loading && (
        <Group title={t.settings.account}>
          <SkeletonRows label={t.settings.loadingAccount} rows={1} />
        </Group>
      )}

      {showAccount && (
        <Group title={t.settings.account}>
          {account ? (
            <>
              <Row
                label={account.name}
                sub={account.email ?? undefined}
                icon={<Avatar name={account.name} url={account.avatarUrl} />}
                chevron
                onClick={() => setAccountOpen(true)}
              />
              <Row label={t.account.signOut} onClick={() => void auth.signOut()} />
            </>
          ) : (
            <Row label={t.settings.signIn} sub={t.settings.signInSub} chevron onClick={() => setSignInOpen(true)} />
          )}
        </Group>
      )}

      {showAccount && account && leaderboard && onEditProfile && (
        <Group title={t.leaderboardProfile.group}>
          {leaderboard.loading ? (
            <SkeletonRows label={t.leaderboardProfile.loading} rows={1} />
          ) : leaderboard.error ? (
            <Row label={t.leaderboardProfile.loadFailed} sub={t.leaderboardProfile.retry} chevron onClick={leaderboard.retry} />
          ) : (
            <Row
              label={leaderboard.profile?.leaderboardOptIn ? t.leaderboardProfile.status.on : t.leaderboardProfile.status.off}
              sub={leaderboard.profile?.leaderboardOptIn ? t.leaderboardProfile.statusSub.on : t.leaderboardProfile.statusSub.off}
              value={leaderboard.profile?.displayName}
              chevron
              onClick={onEditProfile}
            />
          )}
          {!leaderboard.loading && !leaderboard.error && leaderboard.profile?.leaderboardOptIn && (
            <Row
              label={t.leaderboardProfile.leave}
              sub={t.leaderboardProfile.leaveSub}
              onClick={() => void leaderboard.leave().then((ok) => ok && onMessage?.(t.leaderboardProfile.left))}
            />
          )}
        </Group>
      )}

      <Group title={t.settings.progress}>
        <Row label={t.header.copy} onClick={onCopy} />
        <ResetRow treeName={treeName} onReset={onReset} />
      </Group>

      {onShowAll && (
        <Group title={t.settings.features}>
          <Row label={t.settings.showAll} sub={t.settings.showAllSub} checked={showAll} toggle onClick={() => onShowAll(!showAll)} />
        </Group>
      )}

      <ThemeGroup onMessage={onMessage} />
      <IconGroup onMessage={onMessage} />

      <LanguageGroup onLanguage={onLanguage} />

      <Group title={t.settings.about}>
        {onReplayTutorial && <Row label={t.settings.tutorial} sub={t.settings.tutorialSub} chevron onClick={onReplayTutorial} />}
        <Row
          tour="replay"
          label={t.settings.tips}
          sub={t.settings.tipsSub}
          onClick={() => {
            resetScreenTips();
            onMessage?.(t.settings.tipsReset);
          }}
        />
        <a className="settings-row" href="/privacy.html">
          <span className="settings-row-text">
            <span>{t.settings.privacy}</span>
            <span className="settings-row-sub">{t.settings.privacySub}</span>
          </span>
          <Chevron />
        </a>
        <a className="settings-row" href={feedbackLink()}>
          <span className="settings-row-text">
            <span>{t.settings.feedback}</span>
            <span className="settings-row-sub">{t.settings.feedbackSub}</span>
          </span>
          <Chevron />
        </a>
        <div className="settings-row static">
          <span className="settings-row-text">
            <span>{t.settings.videos}</span>
            <span className="settings-row-sub">{t.settings.videosSub}</span>
          </span>
        </div>
        <div className="settings-row static">
          <span className="settings-row-text">
            <span>{t.settings.version}</span>
          </span>
          <span className="settings-row-value">{__APP_VERSION__}</span>
        </div>
      </Group>

      {signInOpen && <SignInDialog onGoogle={auth.signInWithGoogle} onClose={() => setSignInOpen(false)} />}
      {accountOpen && account && (
        <AccountDialog
          account={account}
          onClose={() => setAccountOpen(false)}
          onDelete={async () => {
            const error = await auth.deleteAccount();
            if (!error) {
              setAccountOpen(false);
              onDeleted();
            }
            return error;
          }}
        />
      )}
    </div>
  );
}

function feedbackLink(): string {
  const subject = encodeURIComponent(t.settings.feedbackSubject);
  const body = encodeURIComponent(`\n\n${t.settings.version}: ${__APP_VERSION__}`);
  return `mailto:enzo.abuliak@gmail.com,gjinistefan00@gmail.com?subject=${subject}&body=${body}`;
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="settings-group" aria-label={title}>
      <h2>{title}</h2>
      <div className="settings-list">{children}</div>
    </section>
  );
}

interface RowProps {
  label: string;
  sub?: string;
  value?: string;
  icon?: ReactNode;
  chevron?: boolean;
  danger?: boolean;
  checked?: boolean;
  toggle?: boolean;
  lang?: string;
  tour?: string;
  onClick: () => void;
  radio?: { tabIndex: number; ref: Ref<HTMLButtonElement>; onKeyDown: (e: KeyboardEvent) => void };
}

function Row({ label, sub, value, icon, chevron, danger, checked, toggle, lang, tour, onClick, radio }: RowProps) {
  return (
    <button
      className={`settings-row${danger ? " danger" : ""}`}
      type="button"
      {...radio}
      role={radio ? "radio" : toggle ? "switch" : undefined}
      aria-checked={radio || toggle ? !!checked : undefined}
      aria-current={!radio && !toggle && checked ? "true" : undefined}
      lang={lang}
      data-tour={tour}
      onClick={onClick}
    >
      {icon}
      <span className="settings-row-text">
        <span>{label}</span>
        {sub && <span className="settings-row-sub">{sub}</span>}
      </span>
      {value && <span className="settings-row-value">{value}</span>}
      {chevron && <Chevron />}
      {checked && <Check />}
    </button>
  );
}

function ResetRow({ treeName, onReset }: { treeName: string; onReset: () => void }) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function handle() {
    if (!armed) {
      setArmed(true);
      timer.current = window.setTimeout(() => setArmed(false), 3000);
      return;
    }
    window.clearTimeout(timer.current);
    setArmed(false);
    onReset();
  }

  return (
    <Row
      label={armed ? t.header.resetConfirm : t.settings.reset}
      sub={t.settings.resetSub(treeName)}
      danger
      onClick={handle}
    />
  );
}

function ThemeGroup({ onMessage }: { onMessage?: (text: string) => void }) {
  const [choice, setChoice] = useState(themePreference);
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const titleId = useId();
  const names: Record<ThemePreference, string> = { auto: t.settings.themeAuto, light: t.settings.themeLight, dark: t.settings.themeDark };

  function pick(next: ThemePreference) {
    if (next === choice) return;
    setChoice(next);
    if (!chooseTheme(next)) onMessage?.(t.settings.themeNotSaved);
  }

  function onKeyDown(e: KeyboardEvent, index: number) {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (step === 0) return;
    e.preventDefault();
    const to = (index + step + THEME_PREFERENCES.length) % THEME_PREFERENCES.length;
    pick(THEME_PREFERENCES[to]);
    rows.current[to]?.focus();
  }

  return (
    <section className="settings-group" aria-labelledby={titleId}>
      <h2 id={titleId}>{t.settings.appearance}</h2>
      <div className="settings-list" role="radiogroup" aria-labelledby={titleId}>
        {THEME_PREFERENCES.map((option, i) => (
          <Row
            key={option}
            label={names[option]}
            sub={option === "auto" ? t.settings.themeAutoSub : undefined}
            checked={choice === option}
            onClick={() => pick(option)}
            radio={{
              tabIndex: choice === option ? 0 : -1,
              ref: (el) => {
                rows.current[i] = el;
              },
              onKeyDown: (e) => onKeyDown(e, i),
            }}
          />
        ))}
      </div>
    </section>
  );
}

function IconGroup({ onMessage }: { onMessage?: (text: string) => void }) {
  const [choice, setChoice] = useState(savedAppIcon);
  const names: Record<AppIcon, string> = { dark: t.settings.themeDark, light: t.settings.themeLight };

  function pick(next: AppIcon) {
    setChoice(next);
    if (!chooseAppIcon(next)) onMessage?.(t.settings.themeNotSaved);
  }

  return (
    <Group title={t.settings.appIcon}>
      {APP_ICONS.map((option) => (
        <Row key={option} label={names[option]} sub={option === "dark" ? t.settings.appIconSub : undefined} checked={choice === option} onClick={() => pick(option)} />
      ))}
    </Group>
  );
}

function LanguageGroup({ onLanguage }: { onLanguage: (code: Language | null) => void }) {
  const saved = savedLanguage();
  const nameOf = (code: Language) => LANGUAGES.find((l) => l.code === code)?.name ?? code;
  return (
    <Group title={t.settings.language}>
      <Row
        label={t.settings.phoneLanguage}
        sub={nameOf(deviceLanguage)}
        checked={saved === null}
        onClick={() => onLanguage(null)}
      />
      {LANGUAGES.map(({ code, name }) => (
        <Row key={code} label={name} lang={code} checked={saved === code} onClick={() => onLanguage(code)} />
      ))}
    </Group>
  );
}

function Avatar({ name, url }: { name: string; url: string | null }) {
  return url ? (
    <img className="account-avatar" src={url} alt="" referrerPolicy="no-referrer" />
  ) : (
    <span className="account-avatar" aria-hidden="true">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

function Check() {
  return (
    <svg className="settings-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg className="settings-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}
