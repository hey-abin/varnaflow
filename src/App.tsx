/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Editor from './components/Editor/Canvas';
import AuthWrapper from './components/Auth/AuthWrapper';

export default function App() {
  return (
    <AuthWrapper>
      <Editor />
    </AuthWrapper>
  );
}
