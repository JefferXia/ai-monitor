import React from 'react';
import { Wrench } from 'lucide-react';

interface EmptyProps {
  text: string;
}

const EmptyBox: React.FC<EmptyProps> = ({ text }) => {
  return (
    <div className="flex items-center justify-center h-64 text-gray-500">
      <div className="text-center">
        <div className="text-4xl mb-4 flex justify-center">
          <Wrench size={48} className="text-gray-500" />
        </div>
        <p className="text-lg">{text}</p>
      </div>
    </div>
  );
};

export default EmptyBox; 