import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Box,
  Button,
  Container,
  Heading,
  VStack,
  HStack,
  Text,
  Badge,
  Spinner,
  useToast,
  Card,
  CardHeader,
  CardBody,
  FormControl,
  FormLabel,
  Input,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  useDisclosure,
  Divider,
} from '@chakra-ui/react';
import { ArrowBackIcon } from '@chakra-ui/icons';
import { tasksAPI } from '../services/api';
import { TaskStatus, TaskPriority } from '../types';
import { format } from 'date-fns';

export const TaskDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [actualDuration, setActualDuration] = useState<number>(0);
  const [success, setSuccess] = useState<boolean>(true);

  const { data: task, isLoading, isError } = useQuery({
    queryKey: ['task', id],
    queryFn: () => tasksAPI.getById(Number(id)),
    enabled: !!id,
  });

  const startMutation = useMutation({
    mutationFn: () => tasksAPI.start(Number(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', id] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast({ title: 'Task started', status: 'success', duration: 3000 });
    },
    onError: () => {
      toast({ title: 'Failed to start task', status: 'error', duration: 3000 });
    },
  });

  const completeMutation = useMutation({
    mutationFn: ({ actual_duration, success }: { actual_duration: number; success: boolean }) =>
      tasksAPI.complete(Number(id), { actual_duration, success }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', id] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast({ title: 'Task completed', status: 'success', duration: 3000 });
      onClose();
    },
    onError: () => {
      toast({ title: 'Failed to complete task', status: 'error', duration: 3000 });
    },
  });

  const handleStart = () => {
    startMutation.mutate();
  };

  const handleComplete = () => {
    onOpen();
  };

  const handleSubmitComplete = () => {
    if (actualDuration <= 0) {
      toast({ title: 'Duration must be greater than 0', status: 'error', duration: 3000 });
      return;
    }
    completeMutation.mutate({ actual_duration: actualDuration, success });
  };

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.urgent:
        return 'red';
      case TaskPriority.high:
        return 'orange';
      case TaskPriority.medium:
        return 'yellow';
      case TaskPriority.low:
        return 'blue';
      default:
        return 'gray';
    }
  };

  const getStatusColor = (status: TaskStatus) => {
    switch (status) {
      case TaskStatus.completed:
        return 'green';
      case TaskStatus.in_progress:
        return 'blue';
      case TaskStatus.failed:
        return 'red';
      default:
        return 'gray';
    }
  };

  if (isLoading) {
    return (
      <Container maxW="container.md" py={8}>
        <Spinner size="xl" />
      </Container>
    );
  }

  if (isError || !task) {
    return (
      <Container maxW="container.md" py={8}>
        <VStack spacing={4}>
          <Text color="red.500">Failed to load task or task not found</Text>
          <Button onClick={() => navigate('/app/tasks')}>Back to Tasks</Button>
        </VStack>
      </Container>
    );
  }

  return (
    <Container maxW="container.md" py={8}>
      <VStack spacing={6} align="stretch">
        <HStack>
          <Button leftIcon={<ArrowBackIcon />} onClick={() => navigate('/app/tasks')} variant="ghost">
            Back to Tasks
          </Button>
        </HStack>

        <Card>
          <CardHeader>
            <HStack justify="space-between" align="start">
              <VStack align="start" spacing={2}>
                <Heading size="lg">{task.title}</Heading>
                <HStack>
                  <Badge colorScheme={getPriorityColor(task.priority)}>{task.priority}</Badge>
                  <Badge colorScheme={getStatusColor(task.status)}>{task.status}</Badge>
                </HStack>
              </VStack>
            </HStack>
          </CardHeader>

          <CardBody>
            <VStack align="stretch" spacing={4}>
              {task.description && (
                <Box>
                  <Text fontWeight="bold" mb={2}>
                    Description
                  </Text>
                  <Text color="gray.600">{task.description}</Text>
                </Box>
              )}

              <Divider />

              <HStack justify="space-between">
                <Box>
                  <Text fontSize="sm" color="gray.500">
                    Estimated Duration
                  </Text>
                  <Text fontWeight="medium">
                    {task.estimated_duration ? `${task.estimated_duration} minutes` : 'Not set'}
                  </Text>
                </Box>
                <Box>
                  <Text fontSize="sm" color="gray.500">
                    Created
                  </Text>
                  <Text fontWeight="medium">
                    {format(new Date(task.created_at), 'MMM dd, yyyy HH:mm')}
                  </Text>
                </Box>
              </HStack>

              {task.deadline && (
                <Box>
                  <Text fontSize="sm" color="gray.500">
                    Deadline
                  </Text>
                  <Text fontWeight="medium">{format(new Date(task.deadline), 'MMM dd, yyyy HH:mm')}</Text>
                </Box>
              )}

              {task.completed_at && (
                <Box>
                  <Text fontSize="sm" color="gray.500">
                    Completed At
                  </Text>
                  <Text fontWeight="medium">
                    {format(new Date(task.completed_at), 'MMM dd, yyyy HH:mm')}
                  </Text>
                </Box>
              )}

              <Divider />

              <HStack spacing={4}>
                {task.status === TaskStatus.pending && (
                  <Button
                    colorScheme="blue"
                    onClick={handleStart}
                    isLoading={startMutation.isPending}
                    flex={1}
                  >
                    Start Task
                  </Button>
                )}
                {task.status === TaskStatus.in_progress && (
                  <Button
                    colorScheme="green"
                    onClick={handleComplete}
                    isLoading={completeMutation.isPending}
                    flex={1}
                  >
                    Complete Task
                  </Button>
                )}
                {task.status === TaskStatus.completed && (
                  <Badge colorScheme="green" p={3} borderRadius="md" fontSize="md">
                    Task Completed
                  </Badge>
                )}
                {task.status === TaskStatus.failed && (
                  <Badge colorScheme="red" p={3} borderRadius="md" fontSize="md">
                    Task Failed
                  </Badge>
                )}
              </HStack>
            </VStack>
          </CardBody>
        </Card>
      </VStack>

      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Complete Task</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4}>
              <FormControl isRequired>
                <FormLabel>Actual Duration (minutes)</FormLabel>
                <Input
                  type="number"
                  value={actualDuration}
                  onChange={(e) => setActualDuration(Number(e.target.value))}
                  placeholder="How long did it take?"
                />
              </FormControl>

              <FormControl>
                <FormLabel>Task Outcome</FormLabel>
                <HStack spacing={4}>
                  <Button
                    colorScheme={success ? 'green' : 'gray'}
                    onClick={() => setSuccess(true)}
                    variant={success ? 'solid' : 'outline'}
                  >
                    Success
                  </Button>
                  <Button
                    colorScheme={!success ? 'red' : 'gray'}
                    onClick={() => setSuccess(false)}
                    variant={!success ? 'solid' : 'outline'}
                  >
                    Failed
                  </Button>
                </HStack>
              </FormControl>
            </VStack>
          </ModalBody>

          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onClose}>
              Cancel
            </Button>
            <Button
              colorScheme="blue"
              onClick={handleSubmitComplete}
              isLoading={completeMutation.isPending}
            >
              Submit
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Container>
  );
};
