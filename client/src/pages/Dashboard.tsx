import { useQuery } from '@tanstack/react-query';
import {
  Box,
  Container,
  Heading,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  VStack,
  Text,
  Spinner,
  Alert,
  AlertIcon,
  Card,
  CardHeader,
  CardBody,
  Badge,
  HStack,
} from '@chakra-ui/react';
import { scheduleAPI, analyticsAPI, tasksAPI } from '../services/api';

export const Dashboard = () => {
  const { data: dailySchedule, isLoading: scheduleLoading } = useQuery({
    queryKey: ['dailySchedule'],
    queryFn: scheduleAPI.daily,
  });

  const { data: completionRate, isLoading: rateLoading } = useQuery({
    queryKey: ['completionRate'],
    queryFn: analyticsAPI.completionRate,
  });

  const { data: tasksData, isLoading: tasksLoading } = useQuery({
    queryKey: ['tasks', { status: 'pending', per_page: 5 }],
    queryFn: () => tasksAPI.getAll({ status: 'pending', per_page: 5 }),
  });

  const isLoading = scheduleLoading || rateLoading || tasksLoading;

  if (isLoading) {
    return (
      <Container maxW="container.xl" py={8}>
        <Spinner size="xl" />
      </Container>
    );
  }

  return (
    <Container maxW="container.xl" py={8}>
      <VStack spacing={8} align="stretch">
        <Heading>Dashboard</Heading>

        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={6}>
          <Card>
            <CardBody>
              <Stat>
                <StatLabel>Total Tasks</StatLabel>
                <StatNumber>{completionRate?.total_tasks || 0}</StatNumber>
                <StatHelpText>All time</StatHelpText>
              </Stat>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <Stat>
                <StatLabel>Completion Rate</StatLabel>
                <StatNumber>{completionRate?.completion_rate.toFixed(1) || 0}%</StatNumber>
                <StatHelpText>
                  {completionRate?.completed_tasks} of {completionRate?.total_tasks} completed
                </StatHelpText>
              </Stat>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <Stat>
                <StatLabel>On-Time Completion</StatLabel>
                <StatNumber>
                  {completionRate?.completed_tasks
                    ? ((completionRate.completed_on_time / completionRate.completed_tasks) * 100).toFixed(1)
                    : 0}
                  %
                </StatNumber>
                <StatHelpText>{completionRate?.completed_on_time} on time</StatHelpText>
              </Stat>
            </CardBody>
          </Card>
        </SimpleGrid>

        {dailySchedule && dailySchedule.tasks.length > 0 ? (
          <Card>
            <CardHeader>
              <HStack justify="space-between">
                <Heading size="md">Today's Optimized Schedule</Heading>
                <Badge colorScheme="green">{dailySchedule.model_used}</Badge>
              </HStack>
            </CardHeader>
            <CardBody>
              <VStack align="stretch" spacing={3}>
                {dailySchedule.tasks.slice(0, 5).map((task) => (
                  <Box
                    key={task.task_id}
                    p={4}
                    bg="gray.50"
                    borderRadius="md"
                    borderLeft="4px"
                    borderLeftColor={
                      task.priority === 'urgent'
                        ? 'red.500'
                        : task.priority === 'high'
                        ? 'orange.500'
                        : task.priority === 'medium'
                        ? 'yellow.500'
                        : 'blue.500'
                    }
                  >
                    <HStack justify="space-between">
                      <VStack align="start" spacing={1}>
                        <Text fontWeight="bold">{task.title}</Text>
                        <HStack spacing={2}>
                          <Badge>{task.priority}</Badge>
                          <Text fontSize="sm" color="gray.600">
                            ~{task.predicted_duration.toFixed(0)} min
                          </Text>
                          <Text fontSize="sm" color="gray.600">
                            {(task.completion_probability * 100).toFixed(0)}% chance
                          </Text>
                        </HStack>
                      </VStack>
                      <Text fontSize="2xl" fontWeight="bold" color="gray.400">
                        #{task.rank}
                      </Text>
                    </HStack>
                  </Box>
                ))}
              </VStack>
            </CardBody>
          </Card>
        ) : (
          <Alert status="info">
            <AlertIcon />
            No daily schedule available yet. It will be generated at 6 AM daily.
          </Alert>
        )}

        {tasksData && tasksData.tasks.length > 0 && (
          <Card>
            <CardHeader>
              <Heading size="md">Pending Tasks</Heading>
            </CardHeader>
            <CardBody>
              <VStack align="stretch" spacing={3}>
                {tasksData.tasks.map((task) => (
                  <Box key={task.id} p={3} bg="gray.50" borderRadius="md">
                    <HStack justify="space-between">
                      <VStack align="start" spacing={1}>
                        <Text fontWeight="medium">{task.title}</Text>
                        <Text fontSize="sm" color="gray.600">
                          {task.description}
                        </Text>
                      </VStack>
                      <Badge colorScheme={
                        task.priority === 'urgent' ? 'red' :
                        task.priority === 'high' ? 'orange' :
                        task.priority === 'medium' ? 'yellow' : 'blue'
                      }>
                        {task.priority}
                      </Badge>
                    </HStack>
                  </Box>
                ))}
              </VStack>
            </CardBody>
          </Card>
        )}
      </VStack>
    </Container>
  );
};
