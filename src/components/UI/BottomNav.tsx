import { Link, useLocation } from 'react-router-dom';
import { Home, Calendar, FileText, User } from 'lucide-react';
import { cn } from '../../lib/utils';
import { motion } from 'motion/react';

export default function BottomNav() {
  const location = useLocation();

  const navItems = [
    { path: '/swipe', icon: Home, label: 'Swipe' },
    { path: '/calendar', icon: Calendar, label: 'Calendar' },
    { path: '/scripts', icon: FileText, label: 'Scripts' },
    { path: '/profile', icon: User, label: 'Profile' },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 glass-card border-t border-white/10 pb-safe">
      <div className="flex justify-around items-center h-16 max-w-md mx-auto px-4">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className="relative flex flex-col items-center justify-center w-16 h-full"
            >
              <Icon 
                className={cn(
                  "w-6 h-6 transition-colors duration-200 pointer-events-none",
                  isActive ? "text-[#FF4D6D]" : "text-[#8B8B9E]"
                )} 
              />
              <span className={cn(
                "text-[10px] mt-1 font-medium transition-colors duration-200",
                isActive ? "text-[#FF4D6D]" : "text-[#8B8B9E]"
              )}>
                {item.label}
              </span>
              
              {isActive && (
                <motion.div
                  layoutId="bottomNavIndicator"
                  className="absolute -top-[1px] left-1/2 -translate-x-1/2 w-8 h-[2px] bg-[#FF4D6D] rounded-b-full"
                  initial={false}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
