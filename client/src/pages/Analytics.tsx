import { useQuery } from '@tanstack/react-query';
import {
  Container,
  Heading,
  SimpleGrid,
  VStack,
  Card,
  CardHeader,
  CardBody,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  Spinner,
  Box,
  Text,
} from '@chakra-ui/react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { analyticsAPI } from '../services/api';

const COLORS = ['#3182CE', '#38A169', '#DD6B20', '#E53E3E'];

export const Analytics = () => {
  const { data: completionRate, isLoading: rateLoading } = useQuery({
    queryKey: ['completionRate'],
    queryFn: analyticsAPI.completionRate,
  });

  const { data: durationAccuracy, isLoading: accuracyLoading } = useQuery({
    queryKey: ['durationAccuracy'],
    queryFn: analyticsAPI.durationAccuracy,
  });

  const { data: productivityTrend, isLoading: trendLoading } = useQuery({
    queryKey: ['productivityTrend'],
    queryFn: analyticsAPI.productivityTrend,
  });

  const { data: priorityDistribution, isLoading: distributionLoading } = useQuery({
    queryKey: ['priorityDistribution'],
    queryFn: analyticsAPI.priorityDistribution,
  });

  const isLoading = rateLoading || accuracyLoading || trendLoading || distributionLoading;

  if (isLoading) {
    return (
      <Container maxW="container.xl" py={8}>
        <Spinner size="xl" />
      </Container>
    );
  }

  const priorityData = priorityDistribution
    ? [
        { name: 'Low', value: priorityDistribution.low },
        { name: 'Medium', value: priorityDistribution.medium },
        { name: 'High', value: priorityDistribution.high },
        { name: 'Urgent', value: priorityDistribution.urgent },
      ]
    : [];

  return (
    <Container maxW="container.xl" py={8}>
      <VStack spacing={8} align="stretch">
        <Heading>Analytics</Heading>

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
                  {completionRate?.completed_tasks} of {completionRate?.total_tasks}
                </StatHelpText>
              </Stat>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <Stat>
                <StatLabel>Duration Accuracy</StatLabel>
                <StatNumber>{durationAccuracy?.average_accuracy.toFixed(1) || 0}%</StatNumber>
                <StatHelpText>
                  Based on {durationAccuracy?.tasks_with_estimates || 0} tasks
                </StatHelpText>
              </Stat>
            </CardBody>
          </Card>
        </SimpleGrid>

        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
          <Card>
            <CardHeader>
              <Heading size="md">Priority Distribution</Heading>
            </CardHeader>
            <CardBody>
              {priorityData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={priorityData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) => `${name}: ${value}`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {priorityData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <Text>No data available</Text>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <Heading size="md">Productivity Trend (Last 30 Days)</Heading>
            </CardHeader>
            <CardBody>
              {productivityTrend && productivityTrend.trend_data.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={productivityTrend.trend_data}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="completed_tasks" fill="#3182CE" name="Completed Tasks" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <Text>No data available</Text>
              )}
            </CardBody>
          </Card>
        </SimpleGrid>

        {durationAccuracy && durationAccuracy.accuracy_details.length > 0 && (
          <Card>
            <CardHeader>
              <Heading size="md">Top Duration Estimates</Heading>
            </CardHeader>
            <CardBody>
              <VStack align="stretch" spacing={3}>
                {durationAccuracy.accuracy_details.slice(0, 5).map((task) => (
                  <Box
                    key={task.task_id}
                    p={4}
                    bg="gray.50"
                    borderRadius="md"
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <VStack align="start" spacing={1}>
                      <Text fontWeight="bold">{task.title}</Text>
                      <Text fontSize="sm" color="gray.600">
                        Estimated: {task.estimated} min | Actual: {task.actual} min
                      </Text>
                    </VStack>
                    <Text fontWeight="bold" color={task.accuracy >= 80 ? 'green.500' : 'orange.500'}>
                      {task.accuracy.toFixed(0)}% accurate
                    </Text>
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
