import React, { useState } from 'react';
import { Info, X } from 'lucide-react';

interface RuleSection {
  title: string;
  items: string[];
}

interface RuleInfoModalProps {
  title: string;
  rules?: string[];
  sections?: RuleSection[];
  iconOnly?: boolean;
}

export default function RuleInfoModal({ title, rules, sections, iconOnly }: RuleInfoModalProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className={iconOnly
          ? "flex items-center text-gray-500 hover:text-gray-700 hover:bg-gray-100 p-1.5 rounded-lg transition-colors"
          : "flex items-center gap-1 px-3 py-1.5 text-sm text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"}
      >
        <Info className="w-4 h-4" />
        {!iconOnly && '规则说明'}
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-[200] p-4 backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[80vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Info className="w-5 h-5 text-primary-500" />
                {title}
              </h2>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors p-1 hover:bg-gray-200 rounded-full"
              >
                <X size={20} />
              </button>
            </div>
            <div className="px-6 py-5 overflow-y-auto">
              {sections && sections.length > 0 ? (
                <div className="space-y-5">
                  {sections.map((section, sIdx) => (
                    <div key={sIdx}>
                      <h3 className="text-sm font-semibold text-gray-900 mb-2 pb-1 border-b border-gray-100">
                        {section.title}
                      </h3>
                      <div className="space-y-2">
                        {section.items.map((item, iIdx) => (
                          <div key={iIdx} className="flex items-start gap-2 text-sm text-gray-700 leading-relaxed">
                            <span className="w-5 h-5 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                              {iIdx + 1}
                            </span>
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : rules ? (
                <div className="space-y-3">
                  {rules.map((rule, index) => (
                    <div key={index} className="flex items-start gap-3 text-sm text-gray-700 leading-relaxed">
                      <span className="w-5 h-5 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                        {index + 1}
                      </span>
                      <span>{rule}</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
