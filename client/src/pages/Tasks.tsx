import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Box,
  Button,
  Container,
  Heading,
  VStack,
  HStack,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Badge,
  Select,
  useDisclosure,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  FormControl,
  FormLabel,
  Input,
  Textarea,
  useToast,
  IconButton,
  Spinner,
  Card,
  CardBody,
} from '@chakra-ui/react';
import { AddIcon, DeleteIcon, EditIcon } from '@chakra-ui/icons';
import { tasksAPI } from '../services/api';
import { TaskStatus, TaskPriority, type Task, type TaskCreate } from '../types';

export const Tasks = () => {
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<string>('');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [formData, setFormData] = useState<TaskCreate>({
    title: '',
    description: '',
    priority: TaskPriority.medium,
    estimated_duration: undefined,
  });
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: tasksData, isLoading } = useQuery({
    queryKey: ['tasks', { status: statusFilter, priority: priorityFilter }],
    queryFn: () =>
      tasksAPI.getAll({
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        per_page: 100,
      }),
  });

  const createMutation = useMutation({
    mutationFn: tasksAPI.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast({ title: 'Task created', status: 'success', duration: 3000 });
      handleCloseModal();
    },
    onError: () => {
      toast({ title: 'Failed to create task', status: 'error', duration: 3000 });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Task> }) =>
      tasksAPI.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast({ title: 'Task updated', status: 'success', duration: 3000 });
      handleCloseModal();
    },
    onError: () => {
      toast({ title: 'Failed to update task', status: 'error', duration: 3000 });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: tasksAPI.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast({ title: 'Task deleted', status: 'success', duration: 3000 });
    },
    onError: () => {
      toast({ title: 'Failed to delete task', status: 'error', duration: 3000 });
    },
  });

  const handleOpenCreate = () => {
    setSelectedTask(null);
    setFormData({
      title: '',
      description: '',
      priority: TaskPriority.medium,
      estimated_duration: undefined,
    });
    onOpen();
  };

  const handleOpenEdit = (task: Task) => {
    setSelectedTask(task);
    setFormData({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      estimated_duration: task.estimated_duration || undefined,
    });
    onOpen();
  };

  const handleCloseModal = () => {
    setSelectedTask(null);
    setFormData({
      title: '',
      description: '',
      priority: TaskPriority.medium,
      estimated_duration: undefined,
    });
    onClose();
  };

  const handleSubmit = () => {
    if (selectedTask) {
      updateMutation.mutate({ id: selectedTask.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this task?')) {
      deleteMutation.mutate(id);
    }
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

  return (
    <Container maxW="container.xl" py={8}>
      <VStack spacing={6} align="stretch">
        <HStack justify="space-between">
          <Heading>Tasks</Heading>
          <Button leftIcon={<AddIcon />} colorScheme="blue" onClick={handleOpenCreate}>
            New Task
          </Button>
        </HStack>

        <Card>
          <CardBody>
            <HStack spacing={4}>
              <FormControl maxW="200px">
                <FormLabel>Status</FormLabel>
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="">All</option>
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="failed">Failed</option>
                </Select>
              </FormControl>

              <FormControl maxW="200px">
                <FormLabel>Priority</FormLabel>
                <Select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
                  <option value="">All</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </Select>
              </FormControl>
            </HStack>
          </CardBody>
        </Card>

        {isLoading ? (
          <Spinner />
        ) : (
          <Box overflowX="auto">
            <Table variant="simple">
              <Thead>
                <Tr>
                  <Th>Title</Th>
                  <Th>Priority</Th>
                  <Th>Status</Th>
                  <Th>Duration</Th>
                  <Th>Actions</Th>
                </Tr>
              </Thead>
              <Tbody>
                {tasksData?.tasks.map((task) => (
                  <Tr key={task.id}>
                    <Td>
                      <VStack align="start" spacing={0}>
                        <Box fontWeight="medium">{task.title}</Box>
                        {task.description && (
                          <Box fontSize="sm" color="gray.600">
                            {task.description}
                          </Box>
                        )}
                      </VStack>
                    </Td>
                    <Td>
                      <Badge colorScheme={getPriorityColor(task.priority)}>
                        {task.priority}
                      </Badge>
                    </Td>
                    <Td>
                      <Badge colorScheme={getStatusColor(task.status)}>{task.status}</Badge>
                    </Td>
                    <Td>{task.estimated_duration ? `${task.estimated_duration} min` : '-'}</Td>
                    <Td>
                      <HStack spacing={2}>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate(`/app/tasks/${task.id}`)}
                        >
                          View
                        </Button>
                        <IconButton
                          aria-label="Edit task"
                          icon={<EditIcon />}
                          size="sm"
                          onClick={() => handleOpenEdit(task)}
                        />
                        <IconButton
                          aria-label="Delete task"
                          icon={<DeleteIcon />}
                          size="sm"
                          colorScheme="red"
                          onClick={() => handleDelete(task.id)}
                        />
                      </HStack>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </Box>
        )}
      </VStack>

      <Modal isOpen={isOpen} onClose={handleCloseModal}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{selectedTask ? 'Edit Task' : 'Create Task'}</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4}>
              <FormControl isRequired>
                <FormLabel>Title</FormLabel>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </FormControl>

              <FormControl>
                <FormLabel>Description</FormLabel>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </FormControl>

              <FormControl isRequired>
                <FormLabel>Priority</FormLabel>
                <Select
                  value={formData.priority}
                  onChange={(e) =>
                    setFormData({ ...formData, priority: e.target.value as TaskPriority })
                  }
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </Select>
              </FormControl>

              <FormControl>
                <FormLabel>Estimated Duration (minutes)</FormLabel>
                <Input
                  type="number"
                  value={formData.estimated_duration || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      estimated_duration: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                />
              </FormControl>
            </VStack>
          </ModalBody>

          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={handleCloseModal}>
              Cancel
            </Button>
            <Button
              colorScheme="blue"
              onClick={handleSubmit}
              isLoading={createMutation.isPending || updateMutation.isPending}
            >
              {selectedTask ? 'Update' : 'Create'}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Container>
  );
};
