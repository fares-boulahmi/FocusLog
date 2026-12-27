import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export function TopNavBar({ activeTab, onEndDay, dayLabel = "End Day" }) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  return (
    <header className="sticky top-0 z-40 w-full bg-surface-container dark:bg-surface-container border-b border-outline-variant dark:border-outline-variant">
      <div className="flex justify-between items-center w-full max-w-7xl mx-auto px-4 md:px-8 h-14 md:h-16">
        <div className="flex items-center gap-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-headline-sm font-headline-sm text-on-surface dark:text-on-surface font-bold tracking-tight"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-primary-container"></span>
            <span>FocusLog</span>
            {activeTab === "today" && (
              <span className="md:hidden font-body-sm text-body-sm font-normal text-on-surface-variant">
                · Sat, Dec 26
              </span>
            )}
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            <Link
              to="/"
              className={`font-label-lg text-label-lg pb-1 transition-all duration-150 ${
                activeTab === "today"
                  ? "border-b-2 border-primary dark:border-primary text-primary dark:text-primary font-bold"
                  : "text-on-surface-variant dark:text-on-surface-variant hover:text-on-surface dark:hover:text-on-surface"
              }`}
            >
              Today
            </Link>
            <Link
              to="/areas"
              className={`font-label-lg text-label-lg pb-1 transition-all duration-150 ${
                activeTab === "areas"
                  ? "border-b-2 border-primary dark:border-primary text-primary dark:text-primary font-bold"
                  : "text-on-surface-variant dark:text-on-surface-variant hover:text-on-surface dark:hover:text-on-surface"
              }`}
            >
              Areas
            </Link>
            <Link
              to="/totals"
              className={`font-label-lg text-label-lg pb-1 transition-all duration-150 ${
                activeTab === "totals"
                  ? "border-b-2 border-primary dark:border-primary text-primary dark:text-primary font-bold"
                  : "text-on-surface-variant dark:text-on-surface-variant hover:text-on-surface dark:hover:text-on-surface"
              }`}
            >
              Totals
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-2.5 md:gap-3">
          <button
            type="button"
            onClick={onEndDay}
            style={onEndDay ? undefined : { display: "none" }}
            className="px-3 md:px-4 py-1.5 md:py-2 rounded-lg bg-surface-container-high border border-outline-variant text-on-surface font-label-md md:font-label-lg text-label-md md:text-label-lg hover:bg-surface-variant active:scale-95 transition-all duration-150"
          >
            {dayLabel}
          </button>
          <button
            type="button"
            aria-label="Lock workspace"
            onClick={() => logout()}
            className="p-2 rounded-lg bg-surface-container-high border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-variant active:scale-95 transition-all duration-150 flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-[20px]">lock</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function BottomNavBar({ activeTab }) {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-2 py-2 bg-surface-container-low dark:bg-surface-container-low border-t border-outline-variant/60">
      <Link
        to="/"
        className={`flex flex-col items-center justify-center rounded-xl px-4 py-1.5 transition-all duration-150 active:scale-95 ${
          activeTab === "today"
            ? "bg-primary-container dark:bg-primary-container text-on-primary-container dark:text-on-primary-container"
            : "text-on-surface-variant dark:text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
        }`}
      >
        <span
          className="material-symbols-outlined text-[20px]"
          style={{
            fontVariationSettings:
              activeTab === "today" ? "'FILL' 1" : "'FILL' 0",
          }}
        >
          schedule
        </span>
        <span className="font-label-sm text-label-sm mt-0.5">Today</span>
      </Link>
      <Link
        to="/areas"
        className={`flex flex-col items-center justify-center rounded-xl px-4 py-1.5 transition-all duration-150 active:scale-95 ${
          activeTab === "areas"
            ? "bg-primary-container dark:bg-primary-container text-on-primary-container dark:text-on-primary-container"
            : "text-on-surface-variant dark:text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
        }`}
      >
        <span
          className="material-symbols-outlined text-[20px]"
          style={{
            fontVariationSettings:
              activeTab === "areas" ? "'FILL' 1" : "'FILL' 0",
          }}
        >
          account_tree
        </span>
        <span className="font-label-sm text-label-sm mt-0.5">Areas</span>
      </Link>
      <Link
        to="/totals"
        className={`flex flex-col items-center justify-center rounded-xl px-4 py-1.5 transition-all duration-150 active:scale-95 ${
          activeTab === "totals"
            ? "bg-primary-container dark:bg-primary-container text-on-primary-container dark:text-on-primary-container"
            : "text-on-surface-variant dark:text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
        }`}
      >
        <span
          className="material-symbols-outlined text-[20px]"
          style={{
            fontVariationSettings:
              activeTab === "totals" ? "'FILL' 1" : "'FILL' 0",
          }}
        >
          bar_chart
        </span>
        <span className="font-label-sm text-label-sm mt-0.5">Totals</span>
      </Link>
    </nav>
  );
}
