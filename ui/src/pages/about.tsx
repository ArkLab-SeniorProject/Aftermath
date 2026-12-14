import { useNavigate, useParams } from 'react-router-dom';
import { Box, Button, Paper, Typography } from '../components/base-web';
import { PageContainer } from '../components/molecules/page-container';

const topics: Record<string, string> = {
  verify: 'How we verify our information',
  faqs: 'Frequent asked questions',
  terms: 'Terms, privacy policy, and data use',
  'delete-account': 'Account deletion',
};

export default function AboutPage() {
  const navigate = useNavigate();
  const { topic } = useParams<{ topic: string }>();
  const title = topic ? topics[topic] : undefined;

  return (
    <PageContainer>
      <Button variant='text' onClick={() => navigate('/profile')} sx={{ px: 0, mb: 2 }}>
        ‹ Back to profile
      </Button>
      <Typography variant='h5' fontWeight={700} gutterBottom>
        {title ?? 'About Aftermath'}
      </Typography>
      <Paper sx={{ p: 3, mt: 2 }}>
        {title ? (
          <Typography variant='body1' color='var(--text-secondary)'>
            Coming soon
          </Typography>
        ) : (
          <>
            <Typography variant='h6' fontWeight={700} gutterBottom>
              A clear path forward.
            </Typography>
            <Typography variant='body1' color='var(--text-secondary)' sx={{ mb: 2 }}>
              After a natural disaster, figuring out what to do next can feel overwhelming.
              Aftermath helps you find practical next steps, recovery resources, and ways to prepare
              for the future.
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              <Button variant='outlined' onClick={() => navigate('/recovery/resources')}>
                Recovery resources
              </Button>
              <Button variant='outlined' onClick={() => navigate('/preparedness/resources')}>
                Preparedness resources
              </Button>
            </Box>
          </>
        )}
      </Paper>
    </PageContainer>
  );
}
