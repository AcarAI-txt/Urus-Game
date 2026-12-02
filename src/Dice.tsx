import React from "react";

export const faceRotation: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  2: { x: 0, y: 180 },
  3: { x: 0, y: -90 },
  4: { x: 0, y: 90 },
  5: { x: -90, y: 0 },
  6: { x: 90, y: 0 },
};

export interface DieProps {
  rot: { x: number; y: number };
  rolling: boolean;
  delay?: number;
}

export const Die: React.FC<DieProps> = ({ rot, rolling, delay = 0 }) => {
  return (
    <div className="dice-scene select-none">
      <div
        className={`dice-cube ${rolling ? "rolling-anim" : ""}`}
        style={{
          transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`,
          transition: rolling ? "none" : "transform 1.2s cubic-bezier(0.18, 0.89, 0.32, 1.15)",
          transitionDelay: `${delay}ms`,
        }}
      >
        {/* Face 1 */}
        <div className="dice-face face-1">
          <span className="pip pip-center" />
        </div>

        {/* Face 2 */}
        <div className="dice-face face-2">
          <span className="pip pip-top-left" />
          <span className="pip pip-bottom-right" />
        </div>

        {/* Face 3 */}
        <div className="dice-face face-3">
          <span className="pip pip-top-left" />
          <span className="pip pip-center" />
          <span className="pip pip-bottom-right" />
        </div>

        {/* Face 4 */}
        <div className="dice-face face-4">
          <span className="pip pip-top-left" />
          <span className="pip pip-top-right" />
          <span className="pip pip-bottom-left" />
          <span className="pip pip-bottom-right" />
        </div>

        {/* Face 5 */}
        <div className="dice-face face-5">
          <span className="pip pip-top-left" />
          <span className="pip pip-top-right" />
          <span className="pip pip-center" />
          <span className="pip pip-bottom-left" />
          <span className="pip pip-bottom-right" />
        </div>

        {/* Face 6 */}
        <div className="dice-face face-6">
          <div className="pip-col">
            <span className="pip" />
            <span className="pip" />
            <span className="pip" />
          </div>
          <div className="pip-col">
            <span className="pip" />
            <span className="pip" />
            <span className="pip" />
          </div>
        </div>
      </div>
    </div>
  );
};
