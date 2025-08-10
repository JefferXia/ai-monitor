import React from 'react';

interface HeaderProps {
  title: string;
  onBack: () => void;
}

const Header: React.FC<HeaderProps> = ({ title, onBack }) => {
  return (
    <div className="sticky top-0 z-50 flex items-center justify-between p-4 border-b border-gray-200 bg-white">
      <button
        type="button"
        onClick={onBack}
        className="cursor-pointer flex items-center text-base text-gray-500 hover:text-gray-700"
        aria-label="Back to home"
      >
        ← 返回
      </button>
      
      <h2 className="text-xl font-bold text-gray-800 flex-1 text-center">
        {title}
      </h2>
      
      {/* 空白占位，保持标题居中 */}
      <div className="w-12"></div>
    </div>
  );
};

export default Header; 