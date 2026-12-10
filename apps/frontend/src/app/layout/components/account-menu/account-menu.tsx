import { useTranslation } from 'react-i18next';

import { ActionMenu } from '#ui/action-menu/action-menu.tsx';
import { AccountIcon } from '#ui/icons/icons.tsx';

import type { AccountState } from '../../app-layout.types.ts';
import { AccountMenuHeader } from '../account-menu-header/account-menu-header.tsx';

interface AccountMenuProps {
  account: AccountState;
}

export function AccountMenu({ account }: AccountMenuProps) {
  const { t } = useTranslation();

  return (
    <ActionMenu
      label={t('navigation.account')}
      icon={<AccountIcon />}
      header={<AccountMenuHeader name={account.name} email={account.email} />}
      items={[{ id: 'signOut', label: t('account.signOut') }]}
      onAction={account.onAction}
    />
  );
}
