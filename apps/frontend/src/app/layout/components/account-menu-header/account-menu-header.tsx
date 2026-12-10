import { useStyles } from './use-account-menu-header.styles.ts';

interface AccountMenuHeaderProps {
  name: string | null;
  email: string | null;
}

export function AccountMenuHeader({ name, email }: AccountMenuHeaderProps) {
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      {name && <p className={styles.name()}>{name}</p>}
      <p className={styles.email()}>{email}</p>
    </div>
  );
}
