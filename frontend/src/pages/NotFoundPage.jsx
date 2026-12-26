import { Link } from 'react-router-dom';
import { FaHome } from 'react-icons/fa';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import BrandLogo from '../components/BrandLogo.jsx';
import PageTransition from '../components/PageTransition.jsx';

export default function NotFoundPage() {
  const { profile } = usePortfolio();

  return (
    <PageTransition>
      <section className="mx-auto flex max-w-[1152px] flex-col items-center justify-center px-5 py-24 text-center sm:py-28">
        <BrandLogo profile={profile} size="lg" className="mb-6" />
        <span className="rounded-full bg-tint px-4 py-1 text-[14px] font-bold text-secondary dark:bg-surface">
          404
        </span>
        <h1 className="mt-4 text-[30px] font-bold text-dark dark:text-white sm:text-[42px]">
          Page not found
        </h1>
        <p className="mt-3 max-w-md text-[15px] text-light dark:text-slate-400 sm:text-[16px]">
          The page you are looking for does not exist or may have been moved.
        </p>
        <Link to="/" className="btn-primary mt-8 rounded-lg">
          <FaHome className="h-4 w-4" /> Back to Home
        </Link>
      </section>
    </PageTransition>
  );
}
