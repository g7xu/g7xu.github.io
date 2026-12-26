**Summary**: Monolith vs. microservices, distributed-system trade-offs (partial failure, CAP), service discovery / API gateway, and observability.

**Last updated**: 2026-12-25

---

**Common Challenge for Monolithic Application**
- Scalability: how to scale individual components within a single monolithic system (MUST SCALE THE ENTIRE SYSTEM)
- Performance Bottlenecks: the entire application is limited by its slowest module
- Maintainability: Codebase becomes larger and harder to manage & New features increase the risk of breaking existing ones

Monolithic vs. Microservices
- Monolithic: Single application with tightly coupled modules with One codebase, one database
- Microservices Architecture: independent services, each with its own functionality and database. Services communicate via APIs
# Definition of Distributed System
- A system where multiple services run independently across different machines
- Different services work together to achieve a common goal. 
- Pro 
	- Scalability — can scale certain service individually 
	- Flexibility services can be deployed and updated independently 
	- Fault Tolerance — if one service fails, others can continue operating 
- Con
	- Complexity — requires managing and coordinating multiple services 
	- Network Latency — adds overhead due to internal service communication 
	- Data Consistency — hard to keep data synchronized across multiple services
## Distributed System vs. Microservices  
Distributed system is a broader concept where components run on multiple machines. And Microservices are one kind where services are **small, independent and loosely coupled**. 
## What makes it hard
- **Partial failure**: one machine or link fails while the rest keep running. A caller that times out cannot tell whether the request was lost, is still running, or finished and only the reply was lost, so retries are safe only on **idempotent** operations
- **CAP**: when the network splits replicas into groups that cannot talk, a replicated store has to choose
	- Consistency: refuse some requests, so no one reads stale data
	- Availability: keep answering, and accept that replicas may disagree until the split heals
	- Without a split it can offer both, so the choice only bites during a partition
- **Consensus**: replicas agree on one value or order of writes by majority. Any two majorities share at least one replica, so two conflicting decisions cannot both win. 3 replicas survive 1 failure, 5 survive 2
# Breaking Monolithic Architecture
Common SOP
- Identify boundaries: separated by business functionality or bounded context
- Service independence
	- Independently deployable and scalable
	- Avoid tight coupling between services
- Service communication
	- Service interact via REST APIs, gRPC, or message queues
	- Synchronous vs. Asynchronous communication trade-offs
Question to ask
- What services should be independent?
- How do we ensure smooth communication?
- How do we manage data consistency across services?
# Microservices 101

## Database management
- each Microservice manage its own database and schema
- Potential Challenges:  
	- Transaction management issues: one business action spans several databases
		- **Two-phase commit (2PC)**: a coordinator asks every service to prepare, then tells all to commit. Atomic, but participants hold locks and block if the coordinator dies
		- **Saga**: a chain of local transactions, each with a compensating action. Ex. create order → charge card → reserve stock; if stock fails, refund the card and cancel the order. No long locks, but other requests can see the in-between states
	- Data duplication 
	- Slow performance: call services asynchronously or in parallel
## Components
- Service Discovery: enable services to find each other dynamically as the service scale dynamically 
- Service Registry: centralized directory where services register their locations with a service name
	- no hardcode IP address
	- enable automatic load balancing 
- API Gateway: manage external request and routes them to services (Client <--> Backend)
	- Example:  Spring Cloud Gateway
		- Route: defines where and how request should be forward
		- Predicate: a condition that matches incoming HTTP requests 
		- Filter: modify requests or responses before forwarding to the destination service
- Core Services: connect directly to database but not to other services
- Composite services: connect to one or more core services but not connect to database
## Observability
It is extremely important to implement **Logging**, **Monitoring**, and **Tracing** because we want the ability to monitor and understand the internal state of a system from the outside based on the data it generates
### Real-world tools
- Logging: ELK Stack
- Metrics Monitoring: Prometheus + Grafana
- Tracing: Jaeger or Grafana Tempo; Kiali is the console for an Istio service mesh and displays their traces

## Related pages
- [[DynamoDB]] — one distributed database in depth: replication, consistency modes, partitioning
