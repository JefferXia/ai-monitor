import GlassIcons from '../bits/GlassIcons'
import { PencilRuler, MessageSquareText, BookOpenText, Eye } from "lucide-react"

interface HomeProps {
  setSelectedInterface: (interfaceType: string) => void;
  setCurrentPage: (page: string) => void;
}

export default function Home({ setSelectedInterface, setCurrentPage }: HomeProps) {
  const items = [
    { 
      icon: <PencilRuler />, 
      color: 'orange', 
      label: '违规检测',
      onClick: () => {
        setSelectedInterface('wei');
        setCurrentPage('detail');
      }
    },
    { 
      icon: <MessageSquareText />, 
      color: 'purple', 
      label: '评价挖品',
      onClick: () => {
        setSelectedInterface('ping');
        setCurrentPage('detail');
      }
    },
    { 
      icon: <BookOpenText />, 
      color: 'red', 
      label: '追踪达人',
      onClick: () => {
        // 可以为小红书文案添加新的interface类型
        setSelectedInterface('xiaohongshu');
        setCurrentPage('detail');
      }
    },
    { 
      icon: <Eye />, 
      color: 'blue', 
      label: '直播盯盘',
      onClick: () => {
        setSelectedInterface('zhibo');
        setCurrentPage('detail');
      }
    },
  ];

  return (
    <div className="pt-28">
      <GlassIcons items={items} className="custom-class"/>
    </div>
  )
}

