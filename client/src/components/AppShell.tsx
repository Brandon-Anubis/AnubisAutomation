import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Flex,
  HStack,
  IconButton,
  Button,
  useDisclosure,
  Drawer,
  DrawerBody,
  DrawerHeader,
  DrawerOverlay,
  DrawerContent,
  DrawerCloseButton,
  VStack,
  Heading,
  Text,
} from '@chakra-ui/react';
import { HamburgerIcon } from '@chakra-ui/icons';
import { useAuthStore } from '../stores/authStore';

export const AppShell = () => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { label: 'Dashboard', path: '/app/dashboard' },
    { label: 'Tasks', path: '/app/tasks' },
    { label: 'Analytics', path: '/app/analytics' },
  ];

  const NavButton = ({ label, path }: { label: string; path: string }) => (
    <Button
      onClick={() => {
        navigate(path);
        onClose();
      }}
      variant={location.pathname === path ? 'solid' : 'ghost'}
      colorScheme="blue"
      w="full"
      justifyContent="flex-start"
    >
      {label}
    </Button>
  );

  return (
    <Flex h="100vh" direction="column">
      <Box bg="blue.600" color="white" px={4} py={3}>
        <Flex justify="space-between" align="center">
          <HStack spacing={4}>
            <IconButton
              aria-label="Open menu"
              icon={<HamburgerIcon />}
              onClick={onOpen}
              display={{ base: 'flex', md: 'none' }}
              variant="ghost"
              color="white"
            />
            <Heading size="md">Task Automation</Heading>
          </HStack>

          <HStack spacing={4} display={{ base: 'none', md: 'flex' }}>
            {navItems.map((item) => (
              <Button
                key={item.path}
                onClick={() => navigate(item.path)}
                variant={location.pathname === item.path ? 'solid' : 'ghost'}
                colorScheme="whiteAlpha"
              >
                {item.label}
              </Button>
            ))}
            <Button onClick={handleLogout} variant="outline" colorScheme="whiteAlpha">
              Logout
            </Button>
          </HStack>

          <Button
            onClick={handleLogout}
            display={{ base: 'flex', md: 'none' }}
            size="sm"
            variant="outline"
            colorScheme="whiteAlpha"
          >
            Logout
          </Button>
        </Flex>
      </Box>

      <Drawer isOpen={isOpen} placement="left" onClose={onClose}>
        <DrawerOverlay />
        <DrawerContent>
          <DrawerCloseButton />
          <DrawerHeader>Navigation</DrawerHeader>
          <DrawerBody>
            <VStack spacing={2} align="stretch">
              {navItems.map((item) => (
                <NavButton key={item.path} label={item.label} path={item.path} />
              ))}
            </VStack>
          </DrawerBody>
        </DrawerContent>
      </Drawer>

      <Box flex="1" overflow="auto" bg="gray.50">
        <Outlet />
      </Box>
    </Flex>
  );
};
