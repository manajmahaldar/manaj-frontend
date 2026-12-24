import { useState, useContext, useCallback, lazy, Suspense } from 'react';
import Sidebar from './Sidebar';
import WaterWave from './WaterWave';
import { Menu, Bot, Plus } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

// The AI assistants load only when opened
const AIMarketplaceAgentModal = lazy(() => import('../ai/AIMarketplaceAgentModal'));
const FarmingAIAssistantModal = lazy(() => import('../ai/FarmingAIAssistantModal'));

const DashboardLayout = ({ children }) => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isAIAgentOpen, setIsAIAgentOpen] = useState(false);
    const [isFarmingAIAgentOpen, setIsFarmingAIAgentOpen] = useState(false);

    const { user } = useContext(AuthContext);
    const { t } = useLanguage();
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const onMyPosts = /^\/profile\/(listings|posts|saved)/.test(pathname);

    const handleLaunchFormFromAI = useCallback((data) => {
        navigate(data.actionType === 'buying' ? '/post/buy' : '/post', { state: { initialData: data } });
    }, [navigate]);

    if (!user) return children;

    return (
        <div className="min-h-[calc(100vh-56px)] md:min-h-[calc(100vh-64px)] bg-surface-1 flex">
            {/* Sidebar overlay */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/40 z-[55] lg:hidden"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            <Sidebar 
                isOpen={isSidebarOpen} 
                toggleSidebar={() => setIsSidebarOpen(false)} 
                onOpenAIAgent={() => setIsAIAgentOpen(true)}
                onOpenFarmingAIAgent={() => setIsFarmingAIAgentOpen(true)}
            />

            <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
                {/* Section menu (phones): opens the side menu with Learning, orders, saved… */}
                <div className="lg:hidden relative z-10 bg-white md:border-b md:border-border pl-1.5 pr-4 h-14 flex items-center">
                    <button
                        type="button"
                        onClick={() => setIsSidebarOpen(true)}
                        className="h-11 px-2.5 rounded-lg inline-flex items-center gap-2 text-text-primary font-semibold text-base hover:bg-surface-1"
                        aria-label="Open navigation menu"
                    >
                        <Menu size={22} strokeWidth={2} /> {t.navMenu || 'Menu'}
                    </button>
                    {user.role !== 'admin' && (
                        <button
                            type="button"
                            onClick={() => setIsFarmingAIAgentOpen(true)}
                            className="ml-auto h-11 px-3 rounded-lg inline-flex items-center gap-1.5 text-text-primary font-semibold text-base hover:bg-surface-1"
                            title="Ask Farming AI"
                            aria-label="Ask Farming AI"
                        >
                            <Bot size={21} strokeWidth={1.9} /> {t.askAI || 'Ask AI'}
                        </button>
                    )}
                    {onMyPosts && (
                        <Link to="/post/new" className="h-10 pl-3 pr-4 rounded-lg bg-primary text-white font-semibold text-base inline-flex items-center gap-1 hover:bg-primary-dark">
                            <Plus size={20} strokeWidth={2.4} /> {t.navPost || 'Post'}
                        </Link>
                    )}
                </div>
                <div className="md:hidden relative z-10"><WaterWave /></div>

                {/* Main content */}
                <main className="water-top flex-1 overflow-x-hidden overflow-y-auto p-4 pt-9 md:p-6 lg:p-8 pb-24 md:pb-8">
                    <div className="max-w-[1100px] mx-auto">
                        {children}
                    </div>
                </main>
            </div>

            {/* Farming AI assistant on wide screens; smaller screens have it on the Menu line above.
                Not shown to admins, it's still in the menu. */}
            {user.role !== 'admin' && <button
                onClick={() => setIsFarmingAIAgentOpen(true)}
                type="button"
                className="hidden lg:flex fixed bottom-8 right-8 z-40 w-14 h-14 rounded-full bg-primary text-white shadow-lg items-center justify-center hover:bg-primary-dark transition-colors"
                title="Ask Farming AI"
                aria-label="Ask Farming AI"
            >
                <Bot size={26} strokeWidth={1.75} />
            </button>}

            <Suspense fallback={null}>
                {isAIAgentOpen && (
                    <AIMarketplaceAgentModal
                        isOpen={isAIAgentOpen}
                        onClose={() => setIsAIAgentOpen(false)}
                        onLaunchForm={handleLaunchFormFromAI}
                    />
                )}
                {isFarmingAIAgentOpen && (
                    <FarmingAIAssistantModal
                        isOpen={isFarmingAIAgentOpen}
                        onClose={() => setIsFarmingAIAgentOpen(false)}
                    />
                )}
            </Suspense>
        </div>
    );
};

export default DashboardLayout;
