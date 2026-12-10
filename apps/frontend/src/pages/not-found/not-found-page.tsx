import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <div className="page-container flex flex-col gap-4 py-8 lg:py-12">
      <h1 className="text-section font-bold text-heading">{t('notFound.title')}</h1>
      <Link className="text-link underline" to="/">
        {t('notFound.backToShop')}
      </Link>
    </div>
  );
}
