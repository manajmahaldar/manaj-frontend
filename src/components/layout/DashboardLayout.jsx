import { useState, useContext, useCallback, lazy, Suspense } from 'react';
import Sidebar from './Sidebar';
import { Menu, Bot } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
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
                <div className="lg:hidden bg-white border-b border-border px-2 h-12 flex items-center">
                    <button
                        type="button"
                        onClick={() => setIsSidebarOpen(true)}
                        className="h-10 px-2 rounded-lg inline-flex items-center gap-2 text-text-secondary font-semibold text-sm hover:bg-surface-1"
                        aria-label="Open navigation menu"
                    >
                        <Menu size={20} strokeWidth={1.75} /> {t.navMenu || 'Menu'}
                    </button>
                </div>

                {/* Main content */}
                <main className="flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-6 lg:p-8 pb-24 md:pb-8">
                    <div className="max-w-[1100px] mx-auto">
                        {children}
                    </div>
                </main>
            </div>

            {/* Farming AI assistant (feature unchanged; not shown to admins, it's still in the menu) */}
            {user.role !== 'admin' && <button
                onClick={() => setIsFarmingAIAgentOpen(true)}
                type="button"
                className="fixed bottom-20 right-4 md:bottom-8 md:right-8 z-40 w-14 h-14 rounded-full bg-primary text-white shadow-lg flex items-center justify-center hover:bg-primary-dark transition-colors"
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
