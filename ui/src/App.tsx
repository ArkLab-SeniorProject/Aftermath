import { ApolloProvider } from '@apollo/client/react';
import { Route, Routes } from 'react-router-dom';

import { apolloClient } from './lib/apollo-client';

import RootLayout from './pages/_layout.tsx';
import About from './pages/about.tsx';
import CreateAccount from './pages/create-account.tsx';
import ForgotPassword from './pages/forgot-password.tsx';
import Landing from './pages/index.tsx';
import Login from './pages/login.tsx';
import MapPage from './pages/map.tsx';
import NotFound from './pages/not-found.tsx';
import PreparednessHub from './pages/preparedness/index.tsx';
import PreparednessQuiz from './pages/preparedness/quiz.tsx';
import Profile from './pages/profile/index.tsx';
import AccountDetails from './pages/profile/account-details.tsx';
import EditSituation from './pages/profile/edit-situation.tsx';
import ProfileSituation from './pages/profile/situation.tsx';
import RecoveryHub from './pages/recovery/index.tsx';
import RecoveryGuide from './pages/recovery/guide.tsx';
import RecoveryQuiz from './pages/recovery/quiz.tsx';
import StaySafe from './pages/recovery/stay-safe.tsx';
import ResetPassword from './pages/reset-password.tsx';
import ResourceHub from './pages/resource-hub.tsx';
import StyleGuide from './pages/style-guide.tsx';

export default function App() {
  return (
    <ApolloProvider client={apolloClient}>
      <Routes>
        <Route path='/' element={<RootLayout />}>
          <Route index element={<Landing />} />
          <Route path='map' element={<MapPage />} />
          <Route path='recovery' element={<RecoveryHub />} />
          <Route path='recovery/:guideId' element={<RecoveryGuide />} />
          <Route path='recovery/guide/:guideId' element={<RecoveryGuide />} />
          <Route path='recovery/quiz' element={<RecoveryQuiz />} />
          <Route path='recovery/stay-safe' element={<StaySafe />} />
          <Route path='preparedness' element={<PreparednessHub />} />
          <Route path='preparedness/quiz' element={<PreparednessQuiz />} />
          <Route path='resource-hub' element={<ResourceHub />} />
          <Route path='profile' element={<Profile />} />
          <Route path='profile/account' element={<AccountDetails />} />
          <Route path='profile/situation' element={<ProfileSituation />} />
          <Route path='profile/situation/edit/:question?' element={<EditSituation />} />
          <Route path='about' element={<About />} />
          <Route path='about/:topic' element={<About />} />
          <Route path='style-guide' element={<StyleGuide />} />
          <Route path='login' element={<Login />} />
          <Route path='create-account' element={<CreateAccount />} />
          <Route path='forgot-password' element={<ForgotPassword />} />
          <Route path='reset-password/:token' element={<ResetPassword />} />
          <Route path='*' element={<NotFound />} />
        </Route>
      </Routes>
    </ApolloProvider>
  );
}
