import React from 'react';

export class ClientErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error('InvitaQr Client crash:', error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <pre style={{ padding: 16, margin: 0, whiteSpace: 'pre-wrap', color: '#b91c1c', background: '#fff', fontSize: 12 }}>
          {this.state.error.name}: {this.state.error.message}
          {'\n'}
          {this.state.error.stack}
        </pre>
      );
    }
    return this.props.children;
  }
}
