import React from 'react';

export default class CanvasErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || '3D visualization error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="p-6 rounded-2xl bg-[#11131A] border border-white/10 text-center text-sm text-[#A5A8B2]">
            3D preview is unavailable on this device. All 2D controls remain fully functional.
          </div>
        )
      );
    }
    return this.props.children;
  }
}
