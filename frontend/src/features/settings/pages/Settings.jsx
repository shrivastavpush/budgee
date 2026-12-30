import { lazy, Suspense, useContext, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UserContext } from '@/features/auth/context/UserContextValue'
import { useLogout } from '@/features/auth/hooks/useLogout'
import EditProfileDialog from '@/features/auth/components/EditProfileDialog'
import CloseAccountDialog from '@/features/auth/components/CloseAccountDialog'
import ChangePasswordDialog from '@/features/auth/components/ChangePasswordDialog'
import { Appearance } from '@/features/theme/components/ThemeControls'
import ImportDialog from '../components/ImportDialog'
import FeelSettings from '../components/FeelSettings'
import RemindersSettings from '../components/RemindersSettings'
import { useLock } from '@/features/lock/LockContext'
import {
  homePath,
  setSimple,
  useSimpleMode,
} from '@/features/simple/simpleMode'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import { API_PATHS, downloadFile } from '@/shared/api'
import {
  IconArrowRight,
  IconDelete,
  IconDownload,
  IconEdit,
  IconLock,
  IconLogout,
  IconSell,
  IconUpload,
} from '@/shared/utils/icons'
import { BackLink } from '@/shared/ui/NavLinks'
import PageHeader from '@/shared/ui/PageHeader'
import SwitchRow from '@/shared/ui/SwitchRow'
import CharAvatar from '@/shared/ui/cards/CharAvatar'
import { Button } from '@/shared/ui/primitives/button'
import { Card, CardContent } from '@/shared/ui/primitives/card'
import { STACK } from '@/shared/ui/layoutStyle'
import CardHeading from '@/shared/ui/CardHeading'

// Loaded only when opened (it carries the PIN pad and the biometric code).
const LockSettings = lazy(() => import('@/features/lock/LockSettings'))

// A tappable settings row that leads somewhere (same look as SwitchRow).
const ActionRow = ({ icon: Icon, title, description, onClick, to }) => {
  const body = (
    <>
      <span className="flex items-center gap-3">
        <Icon aria-hidden="true" className="text-xl text-primary" />
        <span>
          <span className="block text-sm font-medium">{title}</span>
          {description && (
            <span className="block text-xs text-muted-foreground">
              {description}
            </span>
          )}
        </span>
      </span>
      <IconArrowRight aria-hidden="true" className="text-muted-foreground" />
    </>
  )
  const cls =
    'state-layer flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 rounded-control bg-surface-container px-4 py-2 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40'
  return to ? (
    <Link to={to} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  )
}

const Section = ({ title, description, children }) => (
  <Card data-card>
    <CardHeading title={title} description={description} />
    <CardContent className="space-y-3">{children}</CardContent>
  </Card>
)

const Settings = () => {
  const { user } = useContext(UserContext)
  const { hidden, toggle } = usePrivacy()
  const lock = useLock()
  const logout = useLogout()
  const simple = useSimpleMode()
  const navigate = useNavigate()
  const [lockOpen, setLockOpen] = useState(false)
  const [dialog, setDialog] = useState(null) // 'profile' | 'password'
  const [exporting, setExporting] = useState(null)

  const exportData = async (kind, path) => {
    setExporting(kind)
    await downloadFile(path, `${kind}-details.xlsx`)
    setExporting(null)
  }

  return (
    <div className={STACK}>
      <BackLink to={homePath(simple)}>{simple ? 'Today' : 'Overview'}</BackLink>
      <PageHeader
        title="Settings"
        description="Your account, look and feel, and data."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start lg:gap-8">
        <div className={STACK}>
          <Card data-card>
            <CardContent className="flex items-center gap-4 pt-6">
              {user?.profileImageUrl ? (
                <img
                  src={user.profileImageUrl}
                  alt=""
                  className="size-14 shrink-0 rounded-full object-cover"
                />
              ) : (
                <CharAvatar
                  fullName={user?.fullName || ''}
                  width="size-14"
                  height="size-14"
                  style="text-lg"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold">
                  {user?.fullName}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {user?.email}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDialog('profile')}
              >
                <IconEdit aria-hidden="true" /> Edit
              </Button>
            </CardContent>
          </Card>

          <Section
            title="Simple mode"
            description="A calmer app on this device"
          >
            <SwitchRow
              title="Simple mode"
              description="Just today's budget, a keypad and your history. Everything else is one switch away."
              checked={simple}
              onCheckedChange={(on) => {
                setSimple(on)
                if (on) navigate('/today')
              }}
            />
          </Section>

          <Section title="Appearance" description="Theme and accent colour">
            <Appearance />
          </Section>

          <Section
            title="Motion and haptics"
            description="How the app moves and feels"
          >
            <FeelSettings />
          </Section>
        </div>

        <div className={STACK}>
          <Section title="Reminders" description="Notifications on this device">
            <RemindersSettings />
          </Section>

          <Section title="Privacy and security">
            <SwitchRow
              title="Hide amounts"
              description="Mask every amount until you reveal them."
              checked={hidden}
              onCheckedChange={toggle}
            />
            <ActionRow
              icon={IconLock}
              title="Change password"
              description="Signs your other devices out."
              onClick={() => setDialog('password')}
            />
            <ActionRow
              icon={IconLock}
              title={`App lock: ${lock.enabled ? 'On' : 'Off'}`}
              description="PIN or biometrics when you open the app."
              onClick={() => setLockOpen(true)}
            />
          </Section>

          <Section title="Data">
            <ActionRow
              icon={IconSell}
              title="Categories"
              description="Rename, recolour or merge."
              to="/categories"
            />
            {[
              [
                'income',
                'Export income',
                API_PATHS.INCOME.DOWNLOAD_INCOME_EXCEL,
              ],
              [
                'expense',
                'Export expenses',
                API_PATHS.EXPENSE.DOWNLOAD_EXPENSE_EXCEL,
              ],
            ].map(([kind, label, path]) => (
              <ActionRow
                key={kind}
                icon={IconDownload}
                title={exporting === kind ? 'Preparing…' : label}
                description="Everything, as an Excel file."
                onClick={() => !exporting && exportData(kind, path)}
              />
            ))}
            <ActionRow
              icon={IconUpload}
              title="Import transactions"
              description="From a CSV or Excel file."
              onClick={() => setDialog('import')}
            />
          </Section>

          <Section
            title="Close account"
            description="Pause it for a while, or delete it for good."
          >
            <ActionRow
              icon={IconDelete}
              title="Deactivate or delete account"
              description="You'll choose and confirm on the next step."
              onClick={() => setDialog('close')}
            />
          </Section>

          <Button variant="outline" className="w-full" onClick={logout}>
            <IconLogout aria-hidden="true" /> Log out
          </Button>
        </div>
      </div>

      {dialog === 'profile' && (
        <EditProfileDialog onClose={() => setDialog(null)} />
      )}
      {dialog === 'close' && (
        <CloseAccountDialog onClose={() => setDialog(null)} />
      )}
      {dialog === 'import' && <ImportDialog onClose={() => setDialog(null)} />}
      {dialog === 'password' && (
        <ChangePasswordDialog onClose={() => setDialog(null)} />
      )}
      {lockOpen && (
        <Suspense fallback={null}>
          <LockSettings open onClose={() => setLockOpen(false)} />
        </Suspense>
      )}
    </div>
  )
}

export default Settings
