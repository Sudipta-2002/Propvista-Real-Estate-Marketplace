import { Link, useLocation } from 'react-router-dom';
import { ArrowLeftRight, Plus, Trash2, X } from 'lucide-react';
import { MAX_COMPARE, useCompare } from '../context/CompareContext';
import { formatPrice, optimizeImageUrl } from '../utils/formatters';

const HIDDEN_ROUTES = [
  '/compare',
  '/login',
  '/register',
  '/forgot-password',
  '/dashboard',
  '/profile',
  '/admin',
];

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=400&fm=webp&q=75';

/**
 * Floating bottom comparison dock shown whenever one or more properties are selected.
 */
export default function CompareBar() {
  const { pathname } = useLocation();
  const { compareList, removeFromCompare, clearCompare } = useCompare();

  if (compareList.length === 0 || HIDDEN_ROUTES.includes(pathname)) {
    return null;
  }

  const readyToCompare = compareList.length >= 2;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-4xl">
      <div className="bg-[#1E1B4B]/95 backdrop-blur-md text-white rounded-2xl shadow-2xl border border-indigo-400/30 p-3 sm:p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Selected Thumbnails */}
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1 md:pb-0">
            {compareList.map((prop) => (
              <div
                key={prop._id}
                className="flex items-center gap-2 bg-white/10 border border-white/15 rounded-xl px-2.5 py-1.5 shrink-0 max-w-[190px]"
              >
                <img
                  src={optimizeImageUrl(prop.images?.[0] || FALLBACK_IMAGE, 400)}
                  alt={prop.title}
                  className="w-9 h-9 rounded-lg object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{prop.title}</p>
                  <p className="text-[11px] font-semibold text-amber-300">
                    {formatPrice(prop.price, prop.listingType)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromCompare(prop._id)}
                  aria-label={`Remove ${prop.title} from compare`}
                  className="p-1 rounded-lg hover:bg-white/20 text-indigo-200 hover:text-white transition-colors shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {compareList.length < MAX_COMPARE && (
              <Link
                to="/compare"
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-indigo-300/50 text-xs font-semibold text-indigo-100 hover:bg-white/10 transition-colors shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                {compareList.length === 1 ? 'Pick 2nd Property' : 'Add 3rd (Optional)'}
              </Link>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between md:justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={clearCompare}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-indigo-200 hover:text-white hover:bg-white/10 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
            <Link
              to="/compare"
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow-lg transition-all ${
                readyToCompare
                  ? 'bg-amber-500 hover:bg-amber-400 text-[#1E1B4B]'
                  : 'bg-indigo-500 hover:bg-indigo-400 text-white'
              }`}
            >
              <ArrowLeftRight className="w-4 h-4" />
              {readyToCompare
                ? `Compare Now (${compareList.length})`
                : 'Select 2nd to Compare'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
