import { AppRegistry } from 'react-native';
import { Provider } from 'react-redux';
import React, { useEffect } from 'react';
import { store } from './src/store';
import Navigation from './src/navigation';
import { connectSocket } from './src/services/socket';

function App() {
  useEffect(() => { connectSocket(); }, []);
  return (
    <Provider store={store}>
      <Navigation />
    </Provider>
  );
}

AppRegistry.registerComponent('councl', () => App);
