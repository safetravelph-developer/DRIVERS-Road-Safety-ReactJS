import { ApolloClient, ApolloProvider, InMemoryCache } from '@apollo/client';
import React, { Component } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './App.css';
import Charts from './screens/chart';
import List from './screens/list';
import Exit from './screens/logout';
import Privacy from './screens/privacy';
import Reports from './screens/reports';
import Root from './screens/root';
import Stph from './screens/stph';

const client = new ApolloClient({
  uri: process.env.REACT_APP_DRIVER_DATA_API_URL,
  cache: new InMemoryCache(),
});

export default class App extends Component {
  render() {
    return (
      <ApolloProvider client={client}>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/driver" replace />} />
            <Route path="/login" element={<Navigate to="/driver" replace />} />
            <Route path="driver" element={<Root />} />
            <Route path="list" element={<List />} />
            <Route path="reports" element={<Reports />} />
            <Route path="charts" element={<Charts />} />
            <Route path="exit" element={<Exit />} />
            <Route path="privacy" element={<Privacy />} />
            <Route path="data-review" element={<Stph />} />
          </Routes>
        </BrowserRouter>
      </ApolloProvider>
    );
  }
}