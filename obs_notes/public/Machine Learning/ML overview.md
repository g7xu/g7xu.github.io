**Summary**: Sub-index for the Machine Learning cluster, plus the foundations: what ML is, key terms, the three types (supervised / unsupervised / reinforcement), and the end-to-end ML pipeline.

**Last updated**: 2026-12-25

---

## Pages in this cluster

**Classical models**
- [[k-means Clustering]] — unsupervised clustering that builds the visual vocabulary
- [[Nearest-Neighbor Classification]] — NN / kNN classification, with pros and cons
- [[Bayesian Classification (MAP & ML)]] — generative classification via likelihood + prior (MAP vs. ML)

**Neural networks**
- [[Neural Network]] — perceptron → MLP, nonlinearity, and how it's trained (gradient descent, SGD, backprop)
- [[Convolutional Neural Network (CNN)]] — the image-specialized network: learned filters, weight sharing, pooling, softmax
- [[CNN Architectures]] — LeNet → AlexNet → VGG → ResNet; depth vs. width, 3×3 stacks, residual connections
- [[Vanishing & Exploding Gradients]] — why deep plain nets fail to optimize, gradient clipping, the residual pathway view

**Training & generalization**
- [[Generalization & Model Validation]] — train/validation/test and why you never tune on test
- [[Regularization]] — constrain capacity: L2/L1, dropout, data augmentation
- [[Transfer Learning]] — reuse a pretrained network for a new task; fine-tuning by data budget

---

**Source:** [Types of Machine Learning – GeeksforGeeks](https://www.geeksforgeeks.org/machine-learning/types-of-machine-learning/)
# What is Machine Learning?
Machine learning builds systems that **learn patterns from data** instead of following rules a person wrote by hand. A spam filter, for example, is not given a list of spam words; it is shown labeled emails and works out which patterns separate them.
# Terms
- **Features**: the inputs the model uses to make a prediction
- **Labels**: the ground-truth answers
- **Training**: adjusting the model's parameters to fit the training data
- **Inference**: using the trained model on new inputs
# Types of Machine Learning
![[types_of_machine_learning_tree_signed.svg|697]]
## Supervised Learning
trained on a labeled dataset: every example comes with the right answer
- **Classification**: predict categorical outputs
- **Regression**: predict continuous values
## Unsupervised Learning
works on unlabeled data, meaning there are no predefined outputs
- **Clustering**: grouping data points into clusters based on their similarity
- **Dimensionality reduction**: describing the data with fewer features while keeping most of the information
- **Association rule learning**: finding items that often occur together (people who buy X also buy Y)
## Reinforcement Learning
an agent learns by trial and error: it acts in an environment, receives rewards, and adjusts its decisions to collect more reward over time
# The ML Pipeline
1. Defining the scope of the problem
2. Data Collection
3. Data Processing (raw data -> clean data)
4. Feature Engineering: finding useful info to make prediction
5. Model Selection: choose a model family that suits the data and the task
6. Training: train model
7. Evaluation: using direct and clear metrics to evaluate model (accuracy, precision/recall, F1 for classification; MSE/RMSE for regression) — and on the right data split, to measure [[Generalization & Model Validation|generalization]] rather than memorization
8. Deployment and monitoring

## Related pages
- [[Generalization & Model Validation]]
- [[Neural Network]]