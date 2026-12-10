import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 p-12">
      <h1 className="text-section font-bold text-heading">{t('notFound.title')}</h1>
      <Link className="text-link underline" to="/">
        {t('notFound.backToShop')}
      </Link>
    </main>
  );
}
